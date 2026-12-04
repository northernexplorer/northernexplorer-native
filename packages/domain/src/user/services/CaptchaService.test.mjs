import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {test} from 'node:test';
import jwt from 'jsonwebtoken';
import {configureDomainConfig, getDomainConfig} from '../../config';
import {CaptchaService} from './CaptchaService.ts';

const secret = 'captcha-test-secret';
configureDomainConfig({
	WEATHER_API_KEY: undefined,
	ACCESS_SECRET: secret,
	REFRESH_SECRET: 'refresh-test-secret',
	EMAIL_API_KEY: undefined,
	EMAIL_FROM: 'captcha@example.test',
	ACTIVATION_SECRET: 'activation-test-secret',
	WEB_URL: 'https://example.test',
	REVENUE_CAT_ACCESS_CODE: 'revenue-cat-test-code',
	REQUIRED_ANDROID_VERSION: '1.0.0',
	REQUIRED_IOS_VERSION: '1.0.0',
	SPACES_DOCUMENT_ROOT: 'documents',
	SPACES_REGION: 'test-region',
	SPACES_BUCKET: 'test-bucket',
	SPACES_ACCESS_KEY: 'test-access-key',
	SPACES_SECRET_KEY: 'test-spaces-secret',
});

class FixedCodeCaptchaService extends CaptchaService {
	generateRandomCode() {
		return 'A2B3C';
	}
}

const service = new FixedCodeCaptchaService();

test('generates a verifiable captcha with the expected SVG and BMP dimensions', () => {
	const result = service.generateCaptcha();
	const bmp = Buffer.from(result.image.replace('data:image/bmp;base64,', ''), 'base64');

	assert.match(result.captchaId, /^[\w-]+\.[\w-]+\.[\w-]+$/);
	assert.match(result.svg, /width="180" height="50"/);
	assert.equal(bmp.toString('ascii', 0, 2), 'BM');
	assert.equal(bmp.readUInt32LE(2), 27054);
	assert.equal(bmp.length, 27054);
	assert.equal(bmp.readInt32LE(18), 180);
	assert.equal(bmp.readInt32LE(22), -50);
	assert.doesNotThrow(() => service.verifyCaptcha(result.captchaId, ' a2b3c '));
});

test('rejects missing and incorrect captcha answers', () => {
	const result = service.generateCaptcha();

	assert.throws(() => service.verifyCaptcha('', 'A2B3C'), /enter the captcha verification code/);
	assert.throws(() => service.verifyCaptcha(result.captchaId, ''), /enter the captcha verification code/);
	assert.throws(() => service.verifyCaptcha(result.captchaId, 'WRONG'), /Incorrect captcha code/);
});

test('rejects invalid signatures, expired tokens, and tokens for another purpose', () => {
	const validPayload = {
		hash: crypto.createHash('sha256').update('A2B3C').digest('hex'),
		nonce: 'test-nonce',
		purpose: 'captcha',
	};
	const invalidToken = `${jwt.sign(validPayload, secret)}-invalid`;
	const expiredToken = jwt.sign(validPayload, secret, {expiresIn: -1});
	const wrongPurposeToken = jwt.sign({...validPayload, purpose: 'access'}, getDomainConfig().ACCESS_SECRET);

	assert.throws(() => service.verifyCaptcha(invalidToken, 'A2B3C'), /expired/);
	assert.throws(() => service.verifyCaptcha(expiredToken, 'A2B3C'), /expired/);
	assert.throws(() => service.verifyCaptcha(wrongPurposeToken, 'A2B3C'), /Invalid verification code/);
});
