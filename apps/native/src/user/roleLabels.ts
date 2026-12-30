import {RolesEnum} from '@northernexplorer/types';

export function formatRoleLabel(role: RolesEnum) {
	return role === RolesEnum.FeaturePreview ? 'Feature Preview' : role;
}
