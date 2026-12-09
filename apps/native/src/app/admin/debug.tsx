import {lazy} from 'react';
import {Layout} from '~/layout/Layout';

const AdminSidebar = lazy(() => import('~/system/AdminSidebar').then(module => ({default: module.AdminSidebar})));
const Debug = lazy(() => import('~/system/Debug').then(module => ({default: module.Debug})));

export default function () {
	return <Layout Content={Debug} title="Debug" displayTitle subtitle="Server Diagnostics & Web Environment" sidebar={[AdminSidebar]} />;
}
