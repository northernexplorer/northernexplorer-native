import {Express} from 'express';
import {ROUTES} from '@northernexplorer/types';
import {BaseController, ControllerConstructor, controllers} from '@northernexplorer/domain';
import {handle} from './handle';
import {statusLimiter, strictAuthLimiter, STATUS_ROUTES, STRICT_ROUTES} from './rateLimiters';

export function registerRoutes(app: Express) {
	Object.entries(ROUTES).forEach(([, controllersObj]) => {
		Object.entries(controllersObj).forEach(([controllerName, methods]) => {
			const ControllerClass: ControllerConstructor | undefined = controllers.find(c => c.name === controllerName);

			if (ControllerClass) {
				Object.entries(methods).forEach(([methodName]) => {
					const path = `/api/${ControllerClass.name}/${methodName}`;
					console.log(`Registering: ${path}`);
					const strictMethods = STRICT_ROUTES[ControllerClass.name];
					const statusMethods = STATUS_ROUTES[ControllerClass.name];

					const methodKey = methodName as keyof BaseController & string;

					if (strictMethods?.includes(methodName)) {
						app.all(path, strictAuthLimiter, handle(ControllerClass, methodKey));
					} else if (statusMethods?.includes(methodName)) {
						app.all(path, statusLimiter, handle(ControllerClass, methodKey));
					} else {
						app.all(path, handle(ControllerClass, methodKey));
					}
				});
			}
		});
	});
}
