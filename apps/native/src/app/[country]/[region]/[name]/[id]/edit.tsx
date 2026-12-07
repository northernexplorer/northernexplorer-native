import {Layout} from '~/layout/Layout';
import {PointOfInterestEdit} from '~/location/PointOfInterestEdit';

export default function () {
	return <Layout Content={PointOfInterestEdit} title="Edit Point of Interest" displayTitle={false} contentOwnsBrowserTitle />;
}
