import {Layout} from '~/layout/Layout';
import {PointOfInterestDetails} from '~/location/PointOfInterestDetails';

export default function () {
	return <Layout Content={PointOfInterestDetails} title="Point of Interest Details" displayTitle={false} contentOwnsBrowserTitle />;
}
