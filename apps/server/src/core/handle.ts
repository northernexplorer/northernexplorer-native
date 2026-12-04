import {Request, Response} from 'express';
import {RequestContext} from '@mikro-orm/core';
import {EntityManager} from '@mikro-orm/postgresql';
import {AuthContext, Repositories, repositories, TokenService} from '@northernexplorer/domain';
import {
	API_TRANSPORT_HEADER,
	API_TRANSPORT_QUERY_PARAM,
	API_TRANSPORT_VERSION,
	decodeApiTransport,
	encodeApiTransport,
} from '@northernexplorer/types';
import {getClientIp} from './getClientIp';

type ControllerConstructor<T> = new (repos: Repositories) => T;
const tokenService = new TokenService();

export function handle<T extends object>(ControllerClass: ControllerConstructor<T>, methodName: keyof T & string) {
	return async (req: Request, res: Response): Promise<void> => {
		const em = RequestContext.getEntityManager()! as EntityManager;
		const repos = repositories(em);
		const controller = new ControllerClass(repos);

		const method = (controller as Record<string, unknown>)[methodName];

		if (typeof method !== 'function') {
			throw new Error(`Method ${methodName} is not a function.`);
		}

		let currentUser: AuthContext | undefined = {ipAddress: getClientIp(req)};
		const authHeader = req.headers.authorization;

		if (authHeader?.startsWith('Bearer ')) {
			try {
				const token = authHeader.substring(7);
				const decodedToken = tokenService.verifyAccessToken(token);
				const user = await repos.user.getById(decodedToken.userId);
				currentUser = {...currentUser, ...decodedToken, roles: user.roles};
			} catch {
				res.status(401).json({error: 'Session Expired'});
				return;
			}
		}

		const acceptsTypedTransport = req.get(API_TRANSPORT_HEADER) === API_TRANSPORT_VERSION;
		const queryParams = {...req.query};
		let transportQueryParams: Record<string, unknown> = {};
		let bodyParams: unknown = req.body;

		if (acceptsTypedTransport) {
			if (req.method === 'GET') {
				const transportQuery = queryParams[API_TRANSPORT_QUERY_PARAM];
				delete queryParams[API_TRANSPORT_QUERY_PARAM];
				let decodedQuery: ReturnType<typeof decodeApiTransport> = {ok: false};
				try {
					decodedQuery = decodeApiTransport(typeof transportQuery === 'string' ? JSON.parse(transportQuery) : null);
				} catch {
					// Invalid transport query payloads are rejected below.
				}
				if (!decodedQuery.ok || decodedQuery.data === null || typeof decodedQuery.data !== 'object' || Array.isArray(decodedQuery.data)) {
					res.status(400).json({error: 'Invalid API transport payload'});
					return;
				}
				transportQueryParams = decodedQuery.data as Record<string, unknown>;
			} else {
				const decodedBody = decodeApiTransport(req.body);
				if (!decodedBody.ok || decodedBody.data === null || typeof decodedBody.data !== 'object' || Array.isArray(decodedBody.data)) {
					res.status(400).json({error: 'Invalid API transport payload'});
					return;
				}
				bodyParams = decodedBody.data;
			}
		}
		const secretHeader =
			authHeader?.match(/^secret\s+(\S.*)$/i)?.[1]?.trim() ||
			(req.headers['secret'] as string) ||
			(bodyParams as Record<string, unknown> | null)?.secret;

		const params = {
			...queryParams,
			...transportQueryParams,
			...req.params,
			...(bodyParams as object),
			secret: secretHeader,
		};

		try {
			const result = await (method as (p: unknown, ctx: unknown) => Promise<unknown>).call(controller, params, currentUser);

			if (result !== undefined && !res.headersSent) {
				if (acceptsTypedTransport) {
					res.setHeader(API_TRANSPORT_HEADER, API_TRANSPORT_VERSION);
					res.json(encodeApiTransport(result));
				} else {
					res.json(result);
				}
			}
		} catch (error: unknown) {
			if (!res.headersSent) {
				const message = error instanceof Error ? error.message : String(error || '');

				if (message.includes('Unauthorized') || message.includes('must be logged in')) {
					res.status(401).json({error: message});
					return;
				}
				if (message.includes('Forbidden') || message.includes('permission to view')) {
					res.status(403).json({error: message});
					return;
				}

				res.status(500).json({error: message || 'Internal Server Error'});
			}
		}
	};
}
