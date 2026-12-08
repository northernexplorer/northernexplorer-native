import React from 'react';
import {Layout} from '~/layout/Layout';
import {NotFound} from '~/layout/NotFound';

export default function NotFoundRoute() {
	return <Layout Content={NotFound} title="Page Not Found" displayTitle={false} />;
}
