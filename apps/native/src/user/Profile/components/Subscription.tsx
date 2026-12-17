import {StyleSheet, Text} from 'react-native';
import {NEButton, NESpinner} from '@northernexplorer/ui';
import {formatMoney} from '@northernexplorer/tools';
import {Link} from 'expo-router';
import {RolesEnum} from '@northernexplorer/types';
import styles from '~/user/styles';
import {useApiFetch} from '~/core/useApiFetch';
import {useAuthentication} from '~/user/state/authentication/useAuthentication';
import {ProfileField, ProfileSection} from '~/user/Profile/components/ProfileSection';

type Props = {
	username: string;
};
export function Subscription({username}: Props) {
	const authentication = useAuthentication();
	const isOwner = authentication?.username === username;
	const isAdmin = authentication?.roles?.includes(RolesEnum.Admin) ?? false;
	const {data, loading} = useApiFetch('user', 'SubscriptionController', 'getByUsername', {
		username,
	});

	if (loading || !data) return <NESpinner />;

	return (
		<ProfileSection title="Membership" description="Your current subscription and renewal information.">
			<ProfileField label="Type" value={data.subscriptionLevel.name} />
			<ProfileField label="Start Date" value={new Date(data.subscription.startDate).toLocaleDateString()} />
			<ProfileField
				label="Renewal Date"
				value={data.subscription.renewalDate ? new Date(data.subscription.renewalDate).toLocaleDateString() : 'Never Expires'}
			/>
			<ProfileField label="Cost" value={formatMoney(data.subscriptionLevel.cost)} />
			<ProfileField label="Description" value={data.subscriptionLevel.description} />
			{(isOwner || isAdmin) && (
				<Link href={`/user/${username}/change-subscription`} asChild>
					<NEButton unstyled primitive="pressable" style={StyleSheet.flatten([styles.button, {marginTop: 16}])}>
						<Text style={styles.buttonText}>Change Subscription</Text>
					</NEButton>
				</Link>
			)}
		</ProfileSection>
	);
}
