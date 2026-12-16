import {useControl} from 'react-map-gl/maplibre';
import maplibregl from 'maplibre-gl';

class ThreeLabelScaleControl extends maplibregl.ScaleControl {
	private updateLabels = () => {
		const match = this._container.textContent.match(/^([\d.]+)\s*(.*)$/);
		if (!match) return;
		const labels = ['0', `${Number(match[1]) / 2} ${match[2]}`, `${match[1]} ${match[2]}`];
		this._container.replaceChildren(
			...labels.map((text, index) => {
				const label = document.createElement('span');
				label.textContent = text;
				Object.assign(label.style, {
					position: 'absolute',
					left: `${index * 50}%`,
					transform: `translateX(-${index * 50}%)`,
					whiteSpace: 'nowrap',
				});
				return label;
			}),
		);
	};

	onAdd(map: maplibregl.Map) {
		const container = super.onAdd(map);
		Object.assign(container.style, styles.scaleControl);
		this.updateLabels();
		map.on('move', this.updateLabels);
		return container;
	}

	onRemove() {
		this._map.off('move', this.updateLabels);
		super.onRemove();
	}
}

export function NativeStyleScaleControl() {
	useControl(() => new ThreeLabelScaleControl(), {position: 'bottom-left'});
	return null;
}

const styles = {
	scaleControl: {
		background: 'linear-gradient(to right, #000 50%, #fff 50%) bottom / 100% 5px no-repeat',
		border: 0,
		borderBottom: '1px solid #000',
		color: '#000',
		fontSize: 10,
		padding: '0 0 6px',
		height: '18px',
		position: 'relative',
		textAlign: 'center' as const,
		textShadow: '-1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff',
	},
};
