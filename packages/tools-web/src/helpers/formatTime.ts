export function formatTime(totalSeconds: number) {
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = Math.floor(totalSeconds % 60);
	const units = [
		{value: days, label: 'day'},
		{value: hours, label: 'hour'},
		{value: minutes, label: 'minute'},
		{value: seconds, label: 'second'},
	].filter(unit => unit.value > 0);

	if (units.length === 0) return '0 seconds';

	return units.map(({value, label}) => `${value} ${label}${value === 1 ? '' : 's'}`).join(', ');
}
