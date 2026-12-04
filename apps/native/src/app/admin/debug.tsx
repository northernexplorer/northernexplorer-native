import {Layout} from '~/layout/Layout';
import {AdminSidebar} from '~/system/AdminSidebar';
import {Debug} from '~/system/Debug';

export default function () {
	return <Layout Content={Debug} title="Debug" displayTitle subtitle="Server Diagnostics & Web Environment" sidebar={[AdminSidebar]} />;
}
