import {Layout} from '~/layout/Layout';
import {Lunar} from '~/environment/Lunar';

export default function () {
	return <Layout Content={Lunar} title="Lunar Calendar" displayTitle={false} />;
}
