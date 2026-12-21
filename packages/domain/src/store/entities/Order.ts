import {Collection} from '@mikro-orm/core';
import {Entity, Enum, ManyToOne, OneToMany, PrimaryKey, Property} from '@mikro-orm/decorators/legacy';
import {CheckoutPricing, DiscountKind, DiscountTarget, OrderStatusEnum, PaymentMethod, ShippingAddress} from '@northernexplorer/types';
import {v4} from 'uuid';
import {User} from '../../user/entities/User';
import {OrderItem} from './OrderItem';

@Entity({tableName: 'store_order'})
export class Order {
	@PrimaryKey({type: 'uuid'})
	id = v4();

	@ManyToOne(() => User)
	user: User;

	@OneToMany(() => OrderItem, item => item.order)
	items = new Collection<OrderItem>(this);

	@Enum({items: () => OrderStatusEnum, default: OrderStatusEnum.Pending})
	status: OrderStatusEnum = OrderStatusEnum.Pending;

	@Property({type: 'datetime'})
	createdAt = new Date();

	@Property({type: 'json', nullable: true})
	shippingAddress: ShippingAddress | null = null;

	@Property({type: 'string', nullable: true})
	paymentMethod: PaymentMethod | null = null;

	@Property({type: 'string', nullable: true})
	squareOrderId: string | null = null;

	@Property({type: 'string', nullable: true})
	squarePaymentLinkId: string | null = null;

	@Property({type: 'text', nullable: true})
	paymentUrl: string | null = null;

	@Property({type: 'double', nullable: true})
	subtotal: number | null = null;

	@Property({type: 'double', nullable: true})
	shipping: number | null = null;

	@Property({type: 'double', default: 0})
	discount: number = 0;

	@Property({type: 'text', nullable: true})
	discountCode: string | null = null;

	@Property({type: 'text', nullable: true})
	discountKind: DiscountKind | null = null;

	@Property({type: 'text', nullable: true})
	discountTarget: DiscountTarget | null = null;

	@Property({type: 'double', nullable: true})
	discountValue: number | null = null;

	@Property({type: 'double', nullable: true})
	gst: number | null = null;

	@Property({type: 'double', nullable: true})
	total: number | null = null;

	@Property({type: 'double', nullable: true})
	totalWeightGrams: number | null = null;

	@Property({type: 'double', nullable: true})
	shippingRate: number | null = null;

	@Property({type: 'double', nullable: true})
	gstRate: number | null = null;

	get pricing(): CheckoutPricing | null {
		const {subtotal, shipping, discount, gst, total, totalWeightGrams, shippingRate, gstRate} = this;
		if (
			subtotal === null ||
			shipping === null ||
			gst === null ||
			total === null ||
			totalWeightGrams === null ||
			shippingRate === null ||
			gstRate === null
		)
			return null;
		return {subtotal, shipping, discount, gst, total, totalWeightGrams, shippingRate, gstRate};
	}

	set pricing(pricing: CheckoutPricing | null) {
		this.subtotal = pricing?.subtotal ?? null;
		this.shipping = pricing?.shipping ?? null;
		this.discount = pricing?.discount ?? 0;
		this.gst = pricing?.gst ?? null;
		this.total = pricing?.total ?? null;
		this.totalWeightGrams = pricing?.totalWeightGrams ?? null;
		this.shippingRate = pricing?.shippingRate ?? null;
		this.gstRate = pricing?.gstRate ?? null;
	}

	constructor(user: User) {
		this.user = user;
	}
}
