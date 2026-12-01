import {hash, compare} from 'bcrypt';
import {BaseRepository} from '../../core/BaseRepository';
import {User} from '../entities/User';
import {UserService} from '../entities/UserService';

export class UserServiceRepository extends BaseRepository<UserService> {
	async getByUser(user: User) {
		return this.findOneOrFail({user});
	}

	async hashPassword(userPassword: string) {
		return hash(userPassword, 12);
	}

	async checkPassword(userInput: string, storedHash: string) {
		return compare(userInput, storedHash);
	}

	async passwordValidation({
		password,
		confirmPassword,
		oldPassword,
		currentHash,
	}: {
		password: string;
		confirmPassword: string;
		oldPassword?: string;
		currentHash?: string;
	}) {
		const isContextChange = oldPassword !== undefined;

		if (password !== confirmPassword) {
			throw new Error(isContextChange ? 'New password and confirmation password do not match' : 'Passwords do not match');
		}

		if (password.length < 8) {
			throw new Error(isContextChange ? 'New password must be at least 8 characters long' : 'Password must be at least 8 characters long');
		}

		if (isContextChange && oldPassword === password) {
			throw new Error('New password cannot be identical to your current password');
		}

		if (isContextChange && currentHash) {
			const isValid = await this.checkPassword(oldPassword, currentHash);
			if (!isValid) {
				throw new Error('The current password you entered is incorrect');
			}
		}
	}
}
