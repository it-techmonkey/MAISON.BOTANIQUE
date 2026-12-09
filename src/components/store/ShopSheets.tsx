'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  trackCartViewed, trackCheckoutFailed, trackCheckoutStarted, trackWhatsAppOrderClicked, trackDeliveryScheduled, trackGiftOptionAdded,
  trackProductSizeSelected, trackProductViewed,
} from '@/lib/analytics/track';
import { withMetaClickId } from '@/lib/analytics/meta-pixel';
import { DeliveryRequiredError, type CartLineView } from '@/lib/cart/use-shop-cart';
import {
  type DeliveryRange, addDays, bookableDays, checkSchedule, dateOpen, deliverySummary, earliestDate, formatDeliveryDate, lastBookableDate, rangeProblem, slotsFor, windowLabel, windowsFor,
  type DeliverySchedule, type ScheduleProblem,
} from '@/lib/delivery';
import { useDubaiNow } from '@/lib/use-today';
import { DELIVERY_FEES, OFFER_CODE, SITE_URL } from '@/lib/site';
import { WELCOME_GIFT_PATH, WELCOME_GIFT_TEXT, isAddonProduct } from '@/lib/addon-products';
import { deliveryRangeFor, REAL_PUMPKIN_HANDLES } from '@/lib/seasonal';
import PumpkinMark from './PumpkinMark';
import { whatsappLink, whatsappMessage } from '@/lib/whatsapp';
import type { Product, ProductSize } from '@/lib/types';
import { PROMISES } from './HeroPromises';
import FreeDeliveryNote from './FreeDeliveryNote';
import SaleTag from './SaleTag';
import { useStore } from './StoreProvider';
import { WhatsAppIcon } from './WhatsAppButton';
import Money from './Money';

const NOTE_LIMIT = 280;

const copy = {
  en: {
    close: 'Close', bag: 'Your bag', bagEmpty: 'Your bag is waiting for a little beauty.',
    bagEmptyDetail: 'Explore the collection and add a flower moment.',
    backToShop: 'Explore the collection',
    addNote: 'Add a gift note', noteCta: 'Add a gift note', noteCtaHint: 'Handwritten on a card in our studio', saveNote: 'Save note', cancelNote: 'Cancel', editNote: 'Edit', removeNote: 'Remove note', noteSavedFor: 'Gift note', quickAdd: 'Add', quickAdded: 'Added',
    presentation: 'Size', giftNote: 'Gift note', notePlaceholder: 'Your message, if you wish…',
    date: 'When should it arrive?',
    dateHint: 'Book today or up to 60 days ahead. One delivery date and time for the whole order.',
    seasonalDateHint: 'Choose one delivery day and time within these dates for the whole order.',
    seasonalWindow: 'Seasonal delivery',
    range_conflict: 'Seasonal gifts with different delivery dates need separate orders. Remove one to choose a delivery date.',
    range_closed: 'Ordering for this seasonal delivery window has ended.',
    orderSeparately: 'Place a separate order',
    windowLegend: 'Time', nightNote: 'Need 9pm – 12am? Order on WhatsApp', missing_date: 'Choose a delivery day and time to continue.', missing_slot: 'Choose a delivery time to continue.',
    date_passed: 'That delivery day has passed. Please choose another.', slot_passed: 'That delivery time has passed. Please choose another.',
    day_closed: "We aren't delivering on that day. Please choose another.",
    deliveryLine: 'Arrives', askAbout: 'Ask about this gift on WhatsApp', askUs: 'Ask us',
    helpOrder: 'Questions? Chat with us on WhatsApp', orderWhatsapp: 'Order on WhatsApp instead', orderOnWhatsapp: 'Order on WhatsApp', orderOnWhatsappHint: 'Your size, card message and delivery time are sent in the chat.',
    addBag: 'Add to bag', subtotal: 'Subtotal',
    offerLine: 'Welcome gift: a free Ferrero Rocher with your first order, with your code at checkout.',
    giftKicker: 'Add to your order', giftKickerFree: 'Your welcome gift', giftAdd: 'Add', giftFree: 'Free',
    giftFreeLine: 'Free with your welcome offer', giftAdded: 'Added to your bag',
    giftOnly: 'The Ferrero Rocher box is an add-on. Add a flower or gift to order it.',
    giftNotApplied: 'The welcome offer could not be applied, so the gift was not added. You can continue without it.',
    included: "What's included", alsoLike: 'You may also like',
    previewCheckout: 'Preview checkout', secureCheckout: 'Continue to secure checkout', chooseTime: 'Choose delivery time',
    reviewTitle: 'Checkout preview', reviewIntro: 'Your selections are saved in this browser for up to 30 days. Checkout is not connected yet; no order or payment will be taken.',
    reviewNotice: 'A real Shopify store, approved product variants, final prices and delivery rules are required before orders can open.',
    backBag: 'Back to bag', remove: 'Remove', quantity: 'Quantity',
    pending: 'Connecting to checkout…', updating: 'Updating your bag…', error: 'Checkout could not open. Please try again.',
    cartError: 'Your bag could not be updated. Please try again.',
    each: 'each', noteLine: 'Gift note',
    pictured: (size: string) => `Pictured: ${size}`, asPictured: 'As pictured', yourCard: 'Your card', handwritten: 'Handwritten in our studio',
    cardEmpty: 'Write what you would say if you were there.', signedAs: 'Signed', secret: 'Keep it a secret', secretSign: 'Someone who adores you',
    dubai: 'Dubai', anotherDay: 'Another day',
    deliveryRow: 'Delivery day and time', earliest: 'Earliest', chooseDelivery: 'Choose day and time', useEarliest: 'Use this time', changeDelivery: 'Change',
    deliverySaved: 'Saved for your order',
    letterLabel: 'Your letter', ageLabel: 'Age on the arrangement', chooseLetter: 'Choose a letter to continue', chooseAge: 'Add the age to continue', chooseCustom: 'Add your personalisation to continue',
    signedLine: 'Signed', anonymousLine: 'Signed anonymously', customLine: 'Personalisation', was: 'was', soldOut: 'Sold out',
    viewDetails: 'View full details',
  },
  ar: {
    close: 'إغلاق', bag: 'حقيبتك', bagEmpty: 'حقيبتك تنتظر لمسة من الجمال.',
    bagEmptyDetail: 'تصفّح المجموعة وأضف لحظة من الزهور.',
    backToShop: 'تصفّح المجموعة',
    addNote: 'أضيفوا رسالة إهداء', noteCta: 'أضيفوا رسالة إهداء', noteCtaHint: 'تُكتب بخط اليد على بطاقة في مشغلنا', saveNote: 'حفظ الرسالة', cancelNote: 'إلغاء', editNote: 'تعديل', removeNote: 'إزالة الرسالة', noteSavedFor: 'رسالة الإهداء', quickAdd: 'أضف', quickAdded: 'تمت الإضافة',
    presentation: 'الحجم', giftNote: 'رسالة الإهداء', notePlaceholder: 'رسالتك إن رغبت…',
    date: 'متى تريد أن تصل؟',
    dateHint: 'احجز لليوم أو حتى ٦٠ يوماً مقدماً. موعد توصيل واحد للطلب كله.',
    seasonalDateHint: 'اختر يوماً ووقتاً للتوصيل ضمن هذه التواريخ للطلب كله.',
    seasonalWindow: 'توصيل المنتجات الموسمية',
    range_conflict: 'الهدايا الموسمية ذات مواعيد التوصيل المختلفة تحتاج إلى طلبات منفصلة. أزل إحداها لاختيار موعد التوصيل.',
    range_closed: 'انتهت فترة طلب التوصيل لهذا المنتج الموسمي.',
    orderSeparately: 'أنشئ طلباً منفصلاً',
    windowLegend: 'الوقت', nightNote: 'تريد من 9 مساءً حتى 12 منتصف الليل؟ اطلب عبر واتساب', missing_date: 'اختر يوم التوصيل ووقته للمتابعة.', missing_slot: 'اختر وقت التوصيل للمتابعة.',
    date_passed: 'انقضى يوم التوصيل هذا. يرجى اختيار يوم آخر.', slot_passed: 'انقضى موعد التوصيل هذا. يرجى اختيار موعد آخر.',
    day_closed: 'لا نوصّل في هذا اليوم. يرجى اختيار يوم آخر.',
    deliveryLine: 'موعد الوصول', askAbout: 'استفسر عن هذه الهدية عبر واتساب', askUs: 'اسألنا',
    helpOrder: 'لديك سؤال؟ تحدّث معنا عبر واتساب', orderWhatsapp: 'اطلب عبر واتساب بدلاً من ذلك', orderOnWhatsapp: 'اطلب عبر واتساب', orderOnWhatsappHint: 'يصل اختيارك للحجم ورسالة البطاقة ووقت التوصيل في المحادثة.',
    addBag: 'أضف إلى الحقيبة', subtotal: 'المجموع الفرعي',
    offerLine: 'هدية الترحيب: علبة فيريرو روشيه مجانية مع طلبك الأول برمزك عند الدفع.',
    giftKicker: 'أضف إلى طلبك', giftKickerFree: 'هديتك الترحيبية', giftAdd: 'أضف', giftFree: 'مجاناً',
    giftFreeLine: 'مجاناً مع عرض الترحيب', giftAdded: 'تمت الإضافة إلى حقيبتك',
    giftOnly: 'علبة فيريرو روشيه إضافة للطلب. أضف زهوراً أو هدية لتتمكن من طلبها.',
    giftNotApplied: 'تعذّر تطبيق عرض الترحيب، لذا لم تُضف الهدية. يمكنك المتابعة بدونه.',
    included: 'ما يتضمنه', alsoLike: 'قد يعجبك أيضاً',
    previewCheckout: 'معاينة الدفع', secureCheckout: 'متابعة الدفع الآمن', chooseTime: 'اختر وقت التوصيل',
    reviewTitle: 'معاينة الدفع', reviewIntro: 'اختياراتك محفوظة في هذا المتصفح لمدة تصل إلى ٣٠ يومًا. الدفع غير متصل بعد؛ لن يُنشأ طلب أو تُحصّل دفعة.',
    reviewNotice: 'يلزم متجر Shopify فعلي ومنتجات معتمدة وأسعار نهائية وقواعد توصيل قبل استقبال الطلبات.',
    backBag: 'العودة إلى الحقيبة', remove: 'إزالة', quantity: 'الكمية',
    pending: 'جارٍ فتح صفحة الدفع…', updating: 'جارٍ تحديث حقيبتك…', error: 'تعذّر فتح صفحة الدفع. يرجى المحاولة مجددًا.',
    cartError: 'تعذّر تحديث حقيبتك. يرجى المحاولة مجدداً.',
    each: 'للوحدة', noteLine: 'رسالة الإهداء',
    pictured: (size: string) => `في الصورة: ${size}`, asPictured: 'كما في الصورة', yourCard: 'بطاقتك', handwritten: 'تُكتب بخط اليد في مشغلنا',
    cardEmpty: 'اكتب ما كنت ستقوله لو كنت هناك.', signedAs: 'التوقيع', secret: 'أبقِها مفاجأة', secretSign: 'شخص يحبك',
    dubai: 'دبي', anotherDay: 'يوم آخر',
    deliveryRow: 'يوم التوصيل ووقته', earliest: 'أقرب موعد', chooseDelivery: 'اختر اليوم والوقت', useEarliest: 'اعتمد هذا الموعد', changeDelivery: 'تغيير',
    deliverySaved: 'تم حفظه لطلبك',
    letterLabel: 'الحرف', ageLabel: 'العمر على التنسيق', chooseLetter: 'اختر الحرف للمتابعة', chooseAge: 'أضف العمر للمتابعة', chooseCustom: 'أضف التخصيص للمتابعة',
    signedLine: 'التوقيع', anonymousLine: 'توقيع مجهول', customLine: 'التخصيص', was: 'بدلاً من', soldOut: 'نفدت الكمية',
    viewDetails: 'عرض كل التفاصيل',
  },
};
type Copy = typeof copy.en;

export function formatAED(value: number, arabic: boolean) {
  return new Intl.NumberFormat(arabic ? 'ar-AE' : 'en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(value);
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="1.7" /></svg>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M3 12h18m-7-7 7 7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** Points down to the delivery picker above the button. */
function DownIcon() {
  return <svg className="ll-down" viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M12 4v16m-6-6 6 6 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function GiftIcon() {
  return (
    <svg className="ll-gift" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="9" width="17" height="11" rx="1" /><path d="M3.5 13h17M12 9v11M12 9c-1-3.5-5-4-5-1.6C7 9 9 9 12 9Zm0 0c1-3.5 5-4 5-1.6C17 9 15 9 12 9Z" />
    </svg>
  );
}

function DialogShell({ children, onClose, label, kind }: { children: ReactNode; onClose: () => void; label: string; kind: 'quickadd' | 'cart' }) {
  const { ar } = useStore();
  const shellRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key !== 'Tab') return;
      const focusable = shellRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href]');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = priorOverflow;
      document.removeEventListener('keydown', handleKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="ll-shop-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={shellRef} className={`ll-shop-panel ll-shop-panel--${kind}`} role="dialog" aria-modal="true" aria-label={label} dir={ar ? 'rtl' : 'ltr'} data-track-location={kind === 'cart' ? 'bag' : 'quick_add'}>
        <button ref={closeRef} className="ll-shop-close" type="button" onClick={onClose} aria-label={copy[ar ? 'ar' : 'en'].close}><CloseIcon /></button>
        {children}
      </section>
    </div>
  );
}

function CardPreview({ message, signedAs, anonymous, t }: { message: string; signedAs: string; anonymous: boolean; t: Copy }) {
  const arabic = /[؀-ۿ]/.test(message);
  return (
    <div className="qa-stage" aria-hidden="true" data-ph-mask>
      <div className="qa-envelope">
        <div className="qa-card">
          <span className="qa-card-mark">MAISON · BOTANIQUE</span>
          <span className={`qa-card-text${arabic ? ' is-arabic' : ''}${message ? '' : ' is-empty'}`}>{message || t.cardEmpty}</span>
          <span className="qa-card-from">{anonymous ? t.secretSign : signedAs}</span>
        </div>
        <div className="qa-pocket" />
        <div className="qa-seal">MB</div>
      </div>
    </div>
  );
}

/** The size a one-tap add uses: the first one in stock. */
const defaultSize = (product: Product) => product.sizes.find((size) => size.available);

/** Size, card and personalisation for one product. Used by the quick-add sheet and the product page. */
export function PurchaseOptions({ product, onAdd, related = [], onOpen, onQuickAdd, compact = false }: {
  product: Product;
  onAdd: (options: { sizeId: string; note: string; signedAs: string; anonymous: boolean; custom: string; delivery?: DeliverySchedule }) => void;
  related?: Product[];
  onOpen?: (product: Product) => void;
  /** Adds a related product with its default size, without leaving this sheet. */
  onQuickAdd?: (product: Product, size: ProductSize) => void;
  /** Leaves out the header and image (the product page shows its own). */
  compact?: boolean;
}) {
  const { ar, live, cart } = useStore();
  const t = copy[ar ? 'ar' : 'en'];
  const nowDubai = useDubaiNow();
  const [delivery, setDelivery] = useState<Partial<DeliverySchedule>>(cart.delivery ?? {});
  useEffect(() => { if (cart.delivery) setDelivery(cart.delivery); }, [cart.delivery]);
  const firstAvailable = product.sizes.find((size) => size.available) ?? product.sizes[0];
  const [sizeId, setSizeId] = useState(defaultSize(product)?.id ?? firstAvailable.id);
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState('');
  const [signedAs, setSignedAs] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [custom, setCustom] = useState('');
  const noteReported = useRef(false);
  const chosen = product.sizes.find((size) => size.id === sizeId) ?? firstAvailable;
  const composition = (ar ? product.compositionAr : product.composition) ?? [];
  const field = product.custom;
  const customMissing = Boolean(field) && !custom.trim();
  const number = product.no ? `N° ${String(product.no).padStart(3, '0')}` : '';
  const name = ar ? product.nameAr : product.name;
  // A seasonal pre-order in the bag (or this product) limits the whole order to its delivery dates.
  const range = deliveryRangeFor([...cart.lines.map((line) => line.handle), product.id]);
  const seasonalProblem = nowDubai ? rangeProblem(range, nowDubai) : null;
  const unavailableSeasonal = seasonalProblem === 'range_conflict' || seasonalProblem === 'range_closed';
  const deliveryChosen = Boolean(delivery.date && delivery.slotId && nowDubai && !checkSchedule(delivery, nowDubai, range));
  // One delivery for the whole order. With pieces already in the bag, a complete choice here is the
  // order's delivery straight away ("Saved for your order"); otherwise it is saved with the add.
  const chooseDelivery = (next: Partial<DeliverySchedule>) => {
    setDelivery(next);
    if (cart.lines.length && next.date && next.slotId && nowDubai && !checkSchedule(next, nowDubai, range)) void cart.setDelivery(next as DeliverySchedule);
  };
  const askLink = whatsappLink(whatsappMessage.product(ar, {
    name, size: ar ? chosen.nameAr : chosen.name,
    price: chosen.available ? formatAED(chosen.price, ar) : '',
    delivery: deliveryChosen ? `${formatDeliveryDate(delivery.date!, ar)} · ${windowLabel(delivery.slotId!, ar)}` : '',
    url: `${SITE_URL}/shop/${product.id}`,
  }));

  // "Order on WhatsApp" on the product page and in the quick-add sheet: this piece, as chosen above, in one message. Offered only when
  // "Add to bag" would be (the size is in stock, a required letter or age is filled in, the dates work).
  const orderOnWhatsapp = chosen.available && !customMissing && !unavailableSeasonal;
  const orderLink = orderOnWhatsapp ? whatsappLink(whatsappMessage.order(ar, {
    name, size: ar ? chosen.nameAr : chosen.name, price: formatAED(chosen.price, ar),
    custom: custom.trim(), note: note.trim(),
    signed: anonymous ? t.anonymousLine : signedAs.trim() ? `${t.signedLine}: ${signedAs.trim()}` : '',
    delivery: deliveryChosen ? `${formatDeliveryDate(delivery.date!, ar)} · ${windowLabel(delivery.slotId!, ar)}` : '',
    url: `${SITE_URL}/shop/${product.id}`,
  })) : null;
  const reportWhatsAppOrder = () => trackWhatsAppOrderClicked([{
    key: product.id, handle: product.id, product, size: chosen, name: product.name, nameAr: product.nameAr,
    sizeName: chosen.name, sizeNameAr: chosen.nameAr, category: product.category, categoryAr: product.categoryAr,
    image: product.imageSmall, note: note.trim(), signedAs: signedAs.trim(), anonymous, custom: custom.trim(),
    quantity: 1, unitPrice: { amount: chosen.price, currencyCode: product.currencyCode },
  }], chosen.price, product.currencyCode, null, deliveryChosen ? delivery as DeliverySchedule : null, compact ? 'product_page' : 'quick_add');

  const chooseSize = (id: string) => {
    setSizeId(id);
    const size = product.sizes.find((item) => item.id === id);
    if (size) trackProductSizeSelected(product, size);
  };
  const reportNote = () => {
    if (noteReported.current || !note.trim()) return;
    noteReported.current = true;
    trackGiftOptionAdded(product, 'gift_note', { note_length: note.trim().length });
  };

  return (
    <>
      <div className="qa-scroll">
        {!compact && <>
          <div className="qa-head">
            <span className="qa-kicker">{number ? `${number} · ` : ''}{ar ? product.categoryAr : product.category}</span>
          </div>
          <div className="qa-hero">
            <img src={product.image} alt={ar ? product.nameAr : (product.imageAlt || product.name)} />
            <div>
              <h2>{name}</h2>
              {composition.length ? <>
                <span className="qa-included">{t.included}</span>
                <ul className="qa-list">{composition.map((item) => <li key={item}>{item}</li>)}</ul>
              </> : <p>{ar ? product.descriptionAr : product.description}</p>}
              <a className="qa-details-link" href={`/shop/${product.id}`}>{t.viewDetails} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </>}

        <fieldset className="qa-section">
          <legend className="qa-legend"><span>{t.presentation}</span><em>{product.sizes.length > 1 ? t.pictured(ar ? product.sizes[0].nameAr : product.sizes[0].name) : t.asPictured}</em></legend>
          <div className="qa-sizes">{product.sizes.map((size, index) => (
            <label key={size.id} className={`qa-size${size.id === sizeId ? ' is-selected' : ''}${size.available ? '' : ' is-unavailable'}`}>
              <input type="radio" name={`qa-size-${product.id}`} value={size.id} checked={size.id === sizeId} disabled={!size.available} onChange={() => chooseSize(size.id)} />
              <span className="qa-size-name"><strong>{ar ? size.nameAr : size.name}</strong>{(ar ? size.detailAr : size.detail) && <em>{ar ? size.detailAr : size.detail}</em>}</span>
              <span className="qa-scale" aria-hidden="true">{Array.from({ length: Math.min(index + 1, 6) }, (_, bar) => <i key={bar} style={{ height: `${9 + bar * 5}px` }} />)}</span>
              <span className="qa-size-price">
                {size.available ? <Money amount={size.price} ar={ar} whole /> : t.soldOut}
                {size.available && size.compareAtPrice && <s aria-label={`${t.was} ${formatAED(size.compareAtPrice, ar)}`}><Money amount={size.compareAtPrice} ar={ar} whole /></s>}
                {size.available && <SaleTag price={size.price} compareAtPrice={size.compareAtPrice} />}
              </span>
            </label>
          ))}</div>
          {field && <div className="qa-custom">
            <label htmlFor={`qa-custom-${product.id}`}>{field.kind === 'letter' ? t.letterLabel : field.kind === 'age' ? t.ageLabel : field.label}</label>
            <input id={`qa-custom-${product.id}`} value={custom} maxLength={field.kind === 'letter' ? 1 : field.kind === 'age' ? 3 : 24}
              inputMode={field.kind === 'age' ? 'numeric' : 'text'}
              onChange={(event) => setCustom(field.kind === 'letter' ? event.target.value.toUpperCase() : event.target.value)}
              placeholder={field.kind === 'letter' ? 'A – Z' : field.kind === 'age' ? '30' : ''} />
          </div>}
        </fieldset>

        {!compact && <FreeDeliveryNote className="qa-free-delivery" />}
        <ProductDelivery t={t} value={delivery} onChange={chooseDelivery} askLink={askLink} range={range} />

        <section className="qa-section" aria-labelledby={`qa-card-title-${product.id}`}>
          <div className="qa-legend"><span id={`qa-card-title-${product.id}`}>{t.yourCard}</span><em>{t.handwritten}</em></div>
          <CardPreview message={note.trim()} signedAs={signedAs.trim()} anonymous={anonymous} t={t} />
          <label className="qa-label" htmlFor={`gift-note-${product.id}`}>{t.giftNote}</label>
          <textarea id={`gift-note-${product.id}`} value={note} maxLength={NOTE_LIMIT} rows={2} onChange={(event) => setNote(event.target.value)} onBlur={reportNote} placeholder={t.notePlaceholder} />
          <div className="qa-sign">
            <input aria-label={t.signedAs} placeholder={t.signedAs} value={signedAs} maxLength={60} disabled={anonymous} onChange={(event) => setSignedAs(event.target.value)} />
            <button type="button" role="switch" aria-checked={anonymous} className="qa-switch" onClick={() => setAnonymous(!anonymous)}><i />{t.secret}</button>
          </div>
        </section>

        {orderLink && <div className="qa-wa-order">
          <a href={orderLink} data-wa-intent="order" onClick={reportWhatsAppOrder} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /><span>{t.orderOnWhatsapp}</span></a>
          <small>{t.orderOnWhatsappHint}</small>
        </div>}

        <ul className="qa-promises" aria-label={ar ? 'وعودنا' : 'Our promises'}>
          {PROMISES.map((item) => <li key={item.text.en}>{item.icon}<span>{ar ? item.text.ar : item.text.en}</span></li>)}
        </ul>
        {related.length > 0 && onOpen && <section className="qa-related" aria-labelledby={`qa-related-title-${product.id}`}>
          <h3 id={`qa-related-title-${product.id}`} className="qa-included">{t.alsoLike}</h3>
          <div className="qa-related-row">{related.map((item) => {
            const size = defaultSize(item);
            return (
              <div className="qa-related-card" key={item.id}>
                <button type="button" onClick={() => onOpen(item)}>
                  <img src={item.imageSmall} alt="" loading="lazy" width="160" height="160" />
                  <span>{ar ? item.nameAr : item.name}</span>
                  <small>{size && <Money amount={size.price} ar={ar} whole />}</small>
                </button>
                {onQuickAdd && size && <button type="button" className={`qa-related-add${added[item.id] ? ' is-added' : ''}`} disabled={added[item.id]}
                  aria-label={`${t.quickAdd}: ${ar ? item.nameAr : item.name}`}
                  onClick={() => { setAdded((current) => ({ ...current, [item.id]: true })); onQuickAdd(item, size); }}>
                  {added[item.id] ? `✓ ${t.quickAdded}` : `+ ${t.quickAdd}`}
                </button>}
              </div>
            );
          })}</div>
        </section>}
      </div>
      <div className="qa-foot">
        {REAL_PUMPKIN_HANDLES.includes(product.id) && <p className="qa-natural"><PumpkinMark />{ar ? 'يقطينة حقيقية قابلة للتحلل، يختلف شكلها ولونها قليلاً عن الصورة.' : 'Real, compostable pumpkin: shape and shade vary slightly from the photo.'}</p>}
        {compact && askLink && <a className="qa-ask" data-wa-intent="product" href={askLink} target="_blank" rel="noopener noreferrer" aria-label={t.askAbout}><WhatsAppIcon /><span>{t.askUs}</span></a>}
        <button className="qa-add" type="button" disabled={customMissing || !chosen.available || unavailableSeasonal}
          onClick={() => onAdd({
            sizeId: chosen.id, note: note.trim(), signedAs: signedAs.trim(), anonymous, custom: custom.trim(),
            ...(deliveryChosen ? { delivery: delivery as DeliverySchedule } : {}),
          })}>
          {seasonalProblem === 'range_conflict' ? t.orderSeparately
            : seasonalProblem === 'range_closed' ? t.range_closed
            : !chosen.available ? t.soldOut
            : customMissing ? (field?.kind === 'letter' ? t.chooseLetter : field?.kind === 'age' ? t.chooseAge : t.chooseCustom)
            : <>{t.addBag} · <Money amount={chosen.price} ar={ar} whole /></>}
        </button>
      </div>
    </>
  );
}

type CardDetails = { signedAs: string; anonymous: boolean };

/** One gift note per product in the bag. Without a note it is an inviting button; it opens the same card, message
 *  and signature the product page has, and a saved note reads back as the card text with Edit and Remove. */
function LineNote({ line, t, onSave }: { line: CartLineView; t: Copy; onSave: (note: string, card: CardDetails) => void }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(line.note);
  const [signedAs, setSignedAs] = useState(line.signedAs);
  const [anonymous, setAnonymous] = useState(line.anonymous);
  const id = useId();
  const arabic = /[؀-ۿ]/.test(line.note);
  const edit = () => { setNote(line.note); setSignedAs(line.signedAs); setAnonymous(line.anonymous); setEditing(true); };
  const save = () => {
    const next = note.trim();
    if (!next) return;
    onSave(next, { signedAs: anonymous ? '' : signedAs.trim(), anonymous });
    if (line.product) trackGiftOptionAdded(line.product, 'gift_note', { note_length: next.length, source: 'bag' });
    setEditing(false);
  };
  if (editing) return (
    <div className="ll-note is-editing" data-ph-mask>
      <label className="ll-note-label" htmlFor={`${id}-note`}>{t.giftNote}</label>
      <textarea id={`${id}-note`} autoFocus value={note} maxLength={NOTE_LIMIT} rows={3} placeholder={t.notePlaceholder} onChange={(event) => setNote(event.target.value)} />
      <span className="ll-note-count" aria-hidden="true">{note.length}/{NOTE_LIMIT}</span>
      <div className="qa-sign">
        <input aria-label={t.signedAs} placeholder={t.signedAs} value={signedAs} maxLength={60} disabled={anonymous} onChange={(event) => setSignedAs(event.target.value)} />
        <button type="button" role="switch" aria-checked={anonymous} className="qa-switch" onClick={() => setAnonymous(!anonymous)}><i />{t.secret}</button>
      </div>
      <div className="ll-note-actions">
        <button type="button" className="ll-note-save" disabled={!note.trim()} onClick={save}>{t.saveNote}</button>
        <button type="button" className="ll-note-cancel" onClick={() => setEditing(false)}>{t.cancelNote}</button>
      </div>
    </div>
  );
  if (line.note) return (
    <div className="ll-note is-saved" data-ph-mask>
      <span className="ll-note-label">{t.noteSavedFor}</span>
      <blockquote className={arabic ? 'is-arabic' : undefined}>{line.note}</blockquote>
      <span className="ll-note-from">{line.anonymous ? t.secretSign : line.signedAs ? `${t.signedLine}: ${line.signedAs}` : ''}</span>
      <div className="ll-note-actions">
        <button type="button" className="ll-note-link" onClick={edit}>{t.editNote}</button>
        <button type="button" className="ll-note-link" onClick={() => onSave('', { signedAs: '', anonymous: false })}>{t.removeNote}</button>
      </div>
    </div>
  );
  return (
    <button type="button" className="ll-note-cta" onClick={edit}>
      <GiftIcon />
      <span><strong>{t.noteCta}</strong><small>{t.noteCtaHint}</small></span>
      <i aria-hidden="true">+</i>
    </button>
  );
}

function QuickAdd({ product }: { product: Product }) {
  const { ar, products, openProduct, addToBag, cart } = useStore();
  const nowDubai = useDubaiNow();
  const name = ar ? product.nameAr : product.name;

  // Opening the sheet is the product view (as on a product page).
  useEffect(() => {
    const size = product.sizes.find((item) => item.available) ?? product.sizes[0];
    trackProductViewed(product, size);
  }, [product]);

  // Three nearby pieces: same room first, then a shared occasion.
  const related = useMemo(() => products
    .filter((item) => item.id !== product.id && item.available && defaultSize(item) && !item.custom
      && !(nowDubai && rangeProblem(deliveryRangeFor([...cart.lines.map((line) => line.handle), item.id]), nowDubai)))
    .map((item) => ({ item, score: (item.room === product.room ? 2 : 0) + (item.occasions.some((o) => product.occasions.includes(o)) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.item.order - b.item.order)
    .slice(0, 3)
    .map(({ item }) => item), [products, product, cart.lines, nowDubai]);

  return (
    <DialogShell key={product.id} onClose={() => openProduct(null)} label={name} kind="quickadd">
      <PurchaseOptions key={product.id} product={product} related={related} onOpen={openProduct}
        onQuickAdd={(item, size) => { void cart.addItem(item, { sizeId: size.id, source: 'related_quick_add' }); }}
        onAdd={(options) => addToBag(product, { ...options, source: 'quick_add' })} />
    </DialogShell>
  );
}

/** The first window that can still be booked, for the collapsed delivery row. */
function earliestSlot(now: NonNullable<ReturnType<typeof useDubaiNow>>, range: DeliveryRange | null = null): DeliverySchedule | null {
  const date = earliestDate(now, range);
  const slot = slotsFor(date, now, range)[0];
  return slot ? { date, slotId: slot.id } : null;
}

/**
 * Delivery day and time on the product page. The picker is always open: it suggests the earliest
 * window and lets the shopper use it or choose another. The choice is for the whole order: saved to
 * the bag at once when it already holds pieces, otherwise with the add. It never blocks "Add to bag".
 */
function ProductDelivery({ t, value, onChange, askLink, range = null }: { t: Copy; value: Partial<DeliverySchedule>; onChange: (next: Partial<DeliverySchedule>) => void; askLink: string | null; range?: DeliveryRange | null }) {
  const { ar } = useStore();
  const now = useDubaiNow();
  const complete = Boolean(value.date && value.slotId && now && !checkSchedule(value, now, range));
  const earliest = now ? earliestSlot(now, range) : null;
  const dayWord = (date: string) => (now && date === now.date ? (ar ? 'اليوم' : 'Today') : now && date === addDays(now.date, 1) ? (ar ? 'غداً' : 'Tomorrow') : formatDeliveryDate(date, ar));
  const describe = (schedule: DeliverySchedule) => `${dayWord(schedule.date)} · ${windowLabel(schedule.slotId, ar)}`;
  return (
    <section className="qa-section qa-delivery" data-ph-mask>
      <div className="pd-row">
        <div className="pd-text">
          <span className="pd-label">{t.deliveryRow}</span>
          {complete
            ? <strong className="pd-value">{describe(value as DeliverySchedule)}<em>{t.deliverySaved}</em></strong>
            : earliest && <span className="pd-value">{t.earliest}: {describe(earliest)}</span>}
        </div>
        <div className="pd-actions">
          {!complete && earliest && <button type="button" className="pd-link" onClick={() => { onChange(earliest); trackDeliveryScheduled(earliest, 'product_page'); }}>{t.useEarliest}</button>}
          {askLink && <a className="pd-ask" data-wa-intent="product" href={askLink} target="_blank" rel="noopener noreferrer" aria-label={t.askAbout} data-tip={t.askAbout}><WhatsAppIcon /></a>}
        </div>
      </div>
      <DeliveryPicker t={t} scope="product" value={value} problem={null} range={range}
        onChange={(next) => { onChange(next); if (next.date && next.slotId && now && !checkSchedule(next, now, range)) trackDeliveryScheduled(next as DeliverySchedule, 'product_page'); }} />
    </section>
  );
}

// One delivery for the whole order: the next open days, any later date up to
// the booking horizon, then a time window. Passed windows are disabled.
function DeliveryPicker({ t, value, onChange, problem, scope = 'bag', range = null }: {
  t: Copy;
  /** Dates a pre-order in the order is limited to. */
  range?: DeliveryRange | null;
  /** 'bag' is the checkout picker; 'product' sits on the product page and must not be mistaken for it. */
  scope?: 'bag' | 'product';
  value: Partial<DeliverySchedule>;
  onChange: (next: Partial<DeliverySchedule>) => void;
  problem: ScheduleProblem | null;
}) {
  const { ar } = useStore();
  const now = useDubaiNow();
  const today = now?.date ?? '';
  const quick = now ? bookableDays(range ? 4 : 3, now, range) : [];
  const date = value.date ?? '';
  const other = Boolean(date) && !quick.includes(date);
  // "Another day" shows when the saved date is outside the quick days, or when the shopper asks for it.
  const [wantOther, setWantOther] = useState(false);
  const showOther = wantOther || other;
  const windows = date && now ? windowsFor(date, now, range) : [];
  const closed = Boolean(date) && Boolean(now) && !dateOpen(date, now!, range);
  const seasonalProblem = now ? rangeProblem(range, now) : null;
  const dayLabel = (iso: string) => {
    if (iso === today) return ar ? 'اليوم' : 'Today';
    if (iso === addDays(today, 1)) return ar ? 'غداً' : 'Tomorrow';
    return new Intl.DateTimeFormat(ar ? 'ar-AE' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
  };
  const chooseDate = (next: string) => {
    const keep = value.slotId && now && windowsFor(next, now, range).some((slot) => slot.id === value.slotId && slot.available);
    onChange({ date: next, slotId: keep ? value.slotId : undefined });
  };

  return (
    <fieldset className={`qa-section${scope === 'bag' ? ' dl-picker' : ' dl-picker-product'}`} data-ph-mask>
      <legend className="qa-legend"><span>{t.date}</span><em>{t.dubai}</em></legend>
      {range && seasonalProblem !== 'range_conflict' && <p className="dl-preorder">{t.seasonalWindow}: {formatDeliveryDate(range.from, ar)} – {formatDeliveryDate(range.to, ar)}</p>}
      {(seasonalProblem === 'range_conflict' || seasonalProblem === 'range_closed') && <p className="ll-cart-date-alert" role="alert">{t[seasonalProblem]}</p>}
      {seasonalProblem !== 'range_conflict' && seasonalProblem !== 'range_closed' && <>
      <div className="qa-days">
        {quick.map((iso) => (
          <label key={iso} className={`qa-day${date === iso && !showOther ? ' is-selected' : ''}`}>
            <input type="radio" name={`${scope}-day`} checked={date === iso && !showOther} onChange={() => { setWantOther(false); chooseDate(iso); }} />
            <span>{dayLabel(iso)}</span><strong>{Number(iso.slice(8))}</strong>
          </label>
        ))}
        <label className={`qa-day${showOther ? ' is-selected' : ''}`}>
          <input type="radio" name={`${scope}-day`} checked={showOther} onChange={() => { setWantOther(true); if (!other) onChange({}); }} />
          <span>{t.anotherDay}</span><strong>…</strong>
        </label>
      </div>
      {showOther && now && <input type="date" min={range && range.from > today ? range.from : today} max={lastBookableDate(now, range)} value={other ? date : ''}
        onChange={(event) => (event.target.value ? chooseDate(event.target.value) : onChange({}))} aria-label={t.date} />}
      {closed && <p className="ll-cart-date-alert" role="alert">{date < today ? t.date_passed : t.day_closed}</p>}
      {date && !closed && <div className="dl-windows" role="radiogroup" aria-label={t.windowLegend}>
        {windows.map((slot) => (
          <label key={slot.id} className={`dl-window${value.slotId === slot.id ? ' is-selected' : ''}${slot.available ? '' : ' is-off'}`}>
            <input type="radio" name={`${scope}-window`} disabled={!slot.available} checked={value.slotId === slot.id}
              onChange={() => onChange({ date, slotId: slot.id })} />
            <bdi>{windowLabel(slot.id, ar)}</bdi>
          </label>
        ))}
      </div>}
      {date && !closed && !range && <a className="dl-night" data-wa-intent="late_delivery" href={whatsappLink(whatsappMessage.general(ar)) ?? undefined} target="_blank" rel="noopener noreferrer">{t.nightNote}</a>}
      {problem && problem !== 'day_closed' && <p className="ll-cart-date-alert" role="alert">{t[problem]}</p>}
      <span className="ll-shop-help">{range ? t.seasonalDateHint : t.dateHint}</span>
      </>}
    </fieldset>
  );
}

/** What a bag line says after its name: the size, or the box description for the add-on. */
function lineSizeLabel(line: CartLineView, arabic: boolean) {
  if (isAddonProduct(line.handle)) return WELCOME_GIFT_TEXT.detail[arabic ? 'ar' : 'en'];
  return arabic ? line.sizeNameAr : line.sizeName;
}

/** The add-on offered in the bag: a box of Ferrero Rocher Moments, free with the welcome offer. */
function GiftAddon({ product, free, busy, onAdd, t, ar }: { product: Product; free: boolean; busy: boolean; onAdd: () => void; t: typeof copy.en; ar: boolean }) {
  const size = product.sizes[0];
  const name = ar ? product.nameAr : product.name;
  return (
    <section className={`bag-gift${free ? ' is-free' : ''}`} aria-label={name}>
      <a className="bag-gift__photo" href={WELCOME_GIFT_PATH} tabIndex={-1} aria-hidden="true"><img src={product.imageSmall} alt="" loading="lazy" /></a>
      <div className="bag-gift__body">
        <span className="bag-gift__kicker">{free ? t.giftKickerFree : t.giftKicker}</span>
        <h3><a href={WELCOME_GIFT_PATH}>{name}</a></h3>
        <p className="bag-gift__detail">{WELCOME_GIFT_TEXT.detail[ar ? 'ar' : 'en']}</p>
        <p className="bag-gift__price">
          {free ? <><strong>{t.giftFree}</strong> <s><Money amount={size.price} ar={ar} whole /></s></> : <strong><Money amount={size.price} ar={ar} whole /></strong>}
        </p>
      </div>
      <button type="button" className="bag-gift__add" onClick={onAdd} disabled={busy || !size.available}>{t.giftAdd}</button>
    </section>
  );
}

function bagSummary(lines: CartLineView[], arabic: boolean) {
  return lines.map((line) => {
    const extras = [line.custom, line.note && `“${line.note}”`].filter(Boolean).join(' · ');
    return `• ${line.quantity} × ${arabic ? line.nameAr : line.name} (${lineSizeLabel(line, arabic)})${extras ? ` · ${extras}` : ''}`;
  }).join('\n');
}

function Bag() {
  const { ar, locale, live, cart, setCartOpen, openOffer, addon } = useStore();
  const t = copy[ar ? 'ar' : 'en'];
  const { lines, subtotal } = cart;
  const now = useDubaiNow();
  const [review, setReview] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [welcomeCode, setWelcomeCode] = useState('');
  // Ticked = the free Ferrero is in the bag with the welcome code. Unticking is remembered for this visit, so a gift the
  // shopper took out is not put back the next time the bag opens.
  const [useWelcome, setUseWelcomeState] = useState(() => {
    try { return sessionStorage.getItem('mb-welcome-gift-off') !== '1'; } catch { return true; }
  });
  const setUseWelcome = (on: boolean) => {
    setUseWelcomeState(on);
    try { if (on) sessionStorage.removeItem('mb-welcome-gift-off'); else sessionStorage.setItem('mb-welcome-gift-off', '1'); } catch { /* Not remembered. */ }
  };
  const welcomeAttempt = useRef('');
  const autoAddGift = useRef(false);
  const removedGiftFor = useRef('');
  const giftLines = lines.filter((line) => isAddonProduct(line.handle));
  const giftInBag = giftLines.length > 0;
  const hasMain = lines.some((line) => !isAddonProduct(line.handle));
  // The Ferrero is an add-on: a bag with only the box can not be ordered, and the box is taken out.
  const onlyGift = giftInBag && !hasMain;
  const giftKeys = giftLines.map((line) => line.key).join(',');
  const bagNow = useRef({ cart, lines });
  bagNow.current = { cart, lines };
  const [problem, setProblem] = useState<ScheduleProblem | null>(null);
  useEffect(() => {
    const sync = () => {
      try { const { code } = JSON.parse(localStorage.getItem('mb-launch-offer-v1') || '{}'); setWelcomeCode(code === OFFER_CODE ? code : ''); } catch { /* No offer. */ }
    };
    sync();
    window.addEventListener('maison-offer-changed', sync);
    return () => window.removeEventListener('maison-offer-changed', sync);
  }, []);
  // The welcome code only works with a flower or gift AND the Ferrero in the bag, so it is applied then and only then.
  useEffect(() => {
    if (!giftInBag) welcomeAttempt.current = '';
    const key = `${cart.shopifyCart?.id || ''}:${welcomeCode}:${giftInBag}`;
    if (!welcomeCode || !useWelcome || !giftInBag || !hasMain || !cart.shopifyCart || !cart.applyWelcomeOffer || welcomeAttempt.current === key) return;
    welcomeAttempt.current = key;
    void cart.applyWelcomeOffer().catch(() => giftNotApplied());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcomeCode, useWelcome, giftInBag, hasMain, cart.shopifyCart?.id, cart.applyWelcomeOffer]);
  // Ticked: the free Ferrero is added for the shopper. Once per tick; taking it out unticks the box, so it is not put back.
  useEffect(() => {
    if (!hasMain) { autoAddGift.current = false; return; }
    if (!welcomeCode || !useWelcome || !addon || giftInBag || review || cart.busy || autoAddGift.current) return;
    autoAddGift.current = true;
    void bagNow.current.cart.addItem(addon, { source: 'bag_extra' });
  }, [welcomeCode, useWelcome, addon, giftInBag, hasMain, review, cart.busy]);
  // The last flower or gift was taken out: the Ferrero goes too (and comes back with the next one while the box is ticked).
  useEffect(() => {
    if (!onlyGift) { removedGiftFor.current = ''; return; }
    if (cart.busy || removedGiftFor.current === giftKeys) return;
    removedGiftFor.current = giftKeys;
    giftLines.forEach((line) => bagNow.current.cart.removeItem(line.key));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onlyGift, giftKeys, cart.busy]);
  function giftNotApplied() {
    setUseWelcome(false);
    bagNow.current.lines.filter((line) => isAddonProduct(line.handle)).forEach((line) => bagNow.current.cart.removeItem(line.key));
    setError(t.giftNotApplied);
  }
  // The shopper took the free Ferrero out: the box is unticked and the code comes off the cart.
  function giftDeclined() {
    if (!welcomeCode || !useWelcome) return;
    setUseWelcome(false);
    void cart.applyWelcomeOffer?.(false).catch(() => setError(t.error));
  }
  // Shopify splits a line in two whenever a discount covers only part of it: the gift into a free line and a paid line, and a flower
  // into the one that "buys" the free gift and the rest. The bag shows ONE row for the same item, and works out the lines behind it.
  type Row = { id: string; gift: boolean; lines: CartLineView[]; first: CartLineView; target: CartLineView; quantity: number; total: number; was: number };
  const rows: Row[] = [];
  for (const line of lines) {
    const gift = isAddonProduct(line.handle);
    const id = gift ? 'gift' : [line.handle, line.size?.id ?? line.sizeName, line.custom, line.note, line.signedAs, line.anonymous].join('|');
    const row = rows.find((item) => item.id === id);
    if (row) row.lines.push(line); else rows.push({ id, gift, lines: [line], first: line, target: line, quantity: 0, total: 0, was: 0 });
  }
  for (const row of rows) {
    row.quantity = row.lines.reduce((sum, line) => sum + line.quantity, 0);
    row.was = row.lines.reduce((sum, line) => sum + line.unitPrice.amount * line.quantity, 0);
    row.total = row.lines.reduce((sum, line) => sum + (line.total?.amount ?? line.unitPrice.amount * line.quantity), 0);
    // + and - act on a line that is paid for (the free box, if any, stays one box).
    row.target = [...row.lines].reverse().find((line) => (line.total?.amount ?? 1) > 0) ?? row.lines[row.lines.length - 1];
  }
  const giftRow = rows.find((row) => row.gift);
  const giftHasFree = !!giftRow && giftRow.total < giftRow.was;
  const removeRow = (row: Row) => {
    if (row.gift) giftDeclined();
    cart.removeItems(row.lines.map((line) => line.key));
  };
  const rowMinus = (row: Row) => {
    if (row.quantity <= 1) { removeRow(row); return; }
    if (row.target.quantity > 1) cart.updateQuantity(row.target.key, row.target.quantity - 1);
    else cart.removeItem(row.target.key);
  };
  const rowPlus = (row: Row) => cart.updateQuantity(row.target.key, row.target.quantity + 1);

  // The bag's own copy of the schedule while it is incomplete; complete
  // choices are saved to the cart straight away.
  const [draft, setDraft] = useState<Partial<DeliverySchedule>>(cart.delivery ?? {});
  useEffect(() => { if (cart.delivery) setDraft(cart.delivery); }, [cart.delivery]);
  const schedule = cart.delivery ?? draft;
  const range = deliveryRangeFor(lines.map((line) => line.handle));
  // Checkout stays closed until a delivery day and a time window that can still be booked are chosen.
  const blocked = checkSchedule(schedule, now ?? undefined, range);
  const needsTime = blocked === 'missing_date' || blocked === 'missing_slot';
  const summary = cart.delivery && !blocked ? deliverySummary(cart.delivery, ar) : '';
  // Seasonal orders need a valid schedule even when the shopper switches to WhatsApp.
  const orderLink = lines.length && !onlyGift && (!range || !blocked)
    ? whatsappLink(whatsappMessage.bag(ar, bagSummary(lines, ar), summary)) : null;
  const close = () => { cart.clearError(); setCartOpen(false); };
  // Orders sent on WhatsApp never reach Shopify checkout, so the tap is recorded with the bag it was sent from.
  const reportWhatsAppOrder = (where: string) => trackWhatsAppOrderClicked(lines, subtotal.amount, subtotal.currencyCode, cart.shopifyCart?.id ?? null, cart.delivery, where);

  // One cart view per opening, reported once the cart has settled.
  const viewReported = useRef(false);
  const latest = useRef({ lines, subtotal, shopifyCart: cart.shopifyCart });
  latest.current = { lines, subtotal, shopifyCart: cart.shopifyCart };
  useEffect(() => {
    if (viewReported.current || cart.busy) return undefined;
    const timer = window.setTimeout(() => {
      viewReported.current = true;
      const settled = latest.current;
      trackCartViewed(settled.lines, settled.subtotal.amount, settled.subtotal.currencyCode, settled.shopifyCart);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [cart.busy]);

  const changeSchedule = (next: Partial<DeliverySchedule>) => {
    setDraft(next);
    setProblem(null);
    setError('');
    if (next.date && next.slotId && !checkSchedule(next, now ?? undefined, range)) {
      void cart.setDelivery(next as DeliverySchedule);
      trackDeliveryScheduled(next as DeliverySchedule, 'bag');
    }
  };

  async function handleCheckout() {
    if (onlyGift) { setError(t.giftOnly); return; }
    const found = checkSchedule(schedule, now ?? undefined, range);
    if (found) {
      trackCheckoutFailed(found, cart.shopifyCart?.id ?? null, subtotal.amount);
      // "Choose delivery time": open the first day that can still be booked so its times show at once.
      // The shopper still picks the time; nothing is chosen for them.
      const firstDay = found === 'missing_date' && now ? bookableDays(1, now, range)[0] : undefined;
      if (firstDay) {
        setDraft({ date: firstDay });
        setProblem('missing_slot');
      } else setProblem(found);
      window.setTimeout(() => document.querySelector<HTMLElement>('.dl-picker')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
      return;
    }
    setPending(true);
    setError('');
    try {
      const url = await cart.checkoutUrl(locale, useWelcome);
      if (!url) { setReview(true); setPending(false); return; }
      trackCheckoutStarted(lines, subtotal.amount, subtotal.currencyCode, cart.shopifyCart?.id ?? null, locale, cart.delivery);
      window.location.assign(withMetaClickId(url));
    } catch (cause) {
      if (cause instanceof DeliveryRequiredError) {
        trackCheckoutFailed(cause.problem, cart.shopifyCart?.id ?? null, subtotal.amount);
        setProblem(cause.problem);
      } else {
        trackCheckoutFailed('checkout_url_error', cart.shopifyCart?.id ?? null, subtotal.amount);
        setError(t.error);
      }
      setPending(false);
    }
  }

  // The gift is free for a shopper who has the welcome code, has not switched it off and has a flower or gift in the bag.
  const giftFree = !!welcomeCode && useWelcome && hasMain;
  const showGiftAddon = !!addon && !review && !giftInBag && hasMain;
  const welcomeApplied = !!cart.shopifyCart?.discountCodes.some((item) => item.applicable && item.code === welcomeCode);
  const afterDiscount = cart.shopifyCart?.total ?? subtotal;
  const discounted = welcomeApplied && afterDiscount.amount < subtotal.amount;
  const welcome = (
    <section className="bag-welcome">
      {welcomeCode ? <>
        <p>{welcomeApplied ? (ar ? 'تم تطبيق هدية الترحيب' : 'Welcome gift applied')
          : !useWelcome ? (ar ? 'ضع علامة في المربع لتحصل على علبة فيريرو روشيه مجانية' : 'Tick the box to get your free Ferrero Rocher')
          : !hasMain ? (ar ? 'أضف زهوراً أو هدية وتُضاف علبة فيريرو روشيه المجانية تلقائياً' : 'Add a flower or gift and your free Ferrero Rocher is added for you')
          : giftInBag || !addon ? (ar ? 'رمز الترحيب جاهز للدفع' : 'Welcome code ready for checkout')
          : (ar ? 'جارٍ إضافة هدية الترحيب…' : 'Adding your welcome gift…')}</p>
        <label><input type="checkbox" checked={useWelcome} disabled={!hasMain && !useWelcome} onChange={(event) => {
          const on = event.target.checked;
          setUseWelcome(on);
          autoAddGift.current = false;
          welcomeAttempt.current = '';
          if (!on) void cart.applyWelcomeOffer?.(false).catch(() => setError(t.error));
        }} />{ar ? 'استخدم عرض الترحيب' : 'Use my welcome offer'}</label>
      </> : <button type="button" className="button button--ghost" onClick={openOffer}>{ar ? 'احصل على علبة فيريرو روشيه مجانية مع طلبك الأول' : 'Get a free Ferrero Rocher with your first order'}</button>}
    </section>
  );

  return (
    <DialogShell onClose={close} label={review ? t.reviewTitle : t.bag} kind="cart">
      <div className="ll-cart-header"><span className="ll-shop-kicker">MAISON BOTANIQUE / DUBAI</span><h2>{review ? t.reviewTitle : t.bag}</h2></div>
      {!review && lines.length === 0 && welcome}
      {review ? (
        <div className="ll-cart-review">
          <div className="ll-review-symbol" aria-hidden="true">MB</div>
          <p className="ll-review-lead">{t.reviewIntro}</p>
          <p>{t.reviewNotice}</p>
          <div className="ll-review-total"><span>{t.subtotal}</span><strong><Money amount={subtotal.amount} ar={ar} whole /></strong></div>
          {orderLink && <a className="ll-shop-primary wa-order" data-wa-intent="order" onClick={() => reportWhatsAppOrder('bag_review')} href={orderLink} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /><span>{t.orderWhatsapp}</span></a>}
          <button className="ll-shop-secondary" type="button" onClick={() => setReview(false)}>{t.backBag}</button>
        </div>
      ) : lines.length === 0 ? (
        <div className="ll-cart-empty">
          {cart.busy ? <p role="status">{t.updating}</p> : <>
            <div className="ll-empty-flower" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M31 54c2-14 2-27 0-42M31 32C13 27 15 13 16 11c12 0 17 9 15 21Zm0 9c4-13 14-18 21-16-1 10-8 16-21 16Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <circle cx="31" cy="12" r="3" fill="currentColor" />
              </svg>
            </div>
            <h3>{t.bagEmpty}</h3><p>{t.bagEmptyDetail}</p>
            {cart.error && <p className="ll-shop-error" role="alert">{t.cartError}</p>}
            <button className="ll-shop-secondary" type="button" onClick={close}>{t.backToShop}</button>
          </>}
        </div>
      ) : <>
        <div className="ll-cart-lines" aria-busy={cart.busy}>
          {welcome}
          {rows.map((row) => {
            const line = row.first;
            const { gift, quantity } = row;
            return (
            <article className="ll-cart-line" key={row.id}>
              <img src={line.image} alt="" />
              <div className="ll-cart-line-info">
                <h3>{line.product ? <a href={`/shop/${line.product.id}`}>{ar ? line.nameAr : line.name}</a> : (ar ? line.nameAr : line.name)}</h3>
                <p>{lineSizeLabel(line, ar)} · <Money amount={line.unitPrice.amount} ar={ar} whole /> {t.each}</p>
                {line.custom && <p className="ll-cart-line-detail">{t.customLine}: {line.custom}</p>}
                {gift && giftFree && giftHasFree && <p className="ll-cart-line-gift">{t.giftFreeLine}</p>}
              </div>
              {!gift && <LineNote line={line} t={t} onSave={(note, card) => row.lines.forEach((item) => cart.updateNote(item.key, note, card))} />}
              <div className="ll-cart-controls">
                <div className="ll-quantity" role="group" aria-label={t.quantity}>
                  <button type="button" onClick={() => rowMinus(row)} disabled={cart.busy} aria-label={`${t.quantity} −`}>−</button>
                  <span aria-live="polite">{quantity}</span>
                  <button type="button" onClick={() => rowPlus(row)} disabled={cart.busy || quantity >= 99} aria-label={`${t.quantity} +`}>+</button>
                </div>
                <strong className="ll-cart-line-total">{gift && giftFree && giftHasFree
                  ? <><s className="ll-cart-was"><Money amount={row.was} ar={ar} whole /></s> {row.total === 0 ? t.giftFree : <Money amount={row.total} ar={ar} whole />}</>
                  : <Money amount={gift ? row.total : row.was} ar={ar} whole />}</strong>
                <button className="ll-remove" type="button" onClick={() => removeRow(row)} disabled={cart.busy}>{t.remove}</button>
              </div>
            </article>
            );
          })}
          {showGiftAddon && addon && <GiftAddon product={addon} free={giftFree} busy={cart.busy} t={t} ar={ar}
            onAdd={() => { void cart.addItem(addon, { source: 'bag_extra' }); }} />}
          <DeliveryPicker t={t} value={schedule} onChange={changeSchedule} problem={problem} range={range} />
        </div>
        <div className="ll-cart-footer">
          <div className="ll-cart-totals">
            <div><span>{t.subtotal}</span><strong>{discounted
              ? <><s className="ll-cart-was"><Money amount={subtotal.amount} ar={ar} whole /></s> <Money amount={afterDiscount.amount} ar={ar} whole /></>
              : <Money amount={subtotal.amount} ar={ar} whole />}</strong></div>
            <p className="ll-cart-fee-note">{ar
              ? <><strong>توصيل مجاني في دبي</strong> · <Money amount={DELIVERY_FEES.otherEmirates} ar={ar} whole /> للإمارات الأخرى</>
              : <><strong>Free delivery in Dubai</strong> · <Money amount={DELIVERY_FEES.otherEmirates} ar={ar} whole /> other emirates</>}</p>
            {summary && <div><span>{t.deliveryLine}</span><span data-ph-mask>{summary}</span></div>}
          </div>
          {blocked && !needsTime && blocked !== 'range_conflict' && blocked !== 'range_closed' && <p className="ll-cart-date-alert" role="status">{t[blocked]}</p>}
          {/* Without a delivery time the button says what to do next and leads to the picker. */}
          <button className={`ll-shop-primary${blocked && !needsTime ? ' is-blocked' : ''}`} type="button" onClick={handleCheckout}
            disabled={pending || cart.busy} aria-disabled={blocked && !needsTime ? true : undefined}>
            <span>{pending ? t.pending : cart.busy ? t.updating : needsTime ? t.chooseTime : live ? t.secureCheckout : t.previewCheckout}</span>{needsTime ? <DownIcon /> : <ArrowIcon />}
          </button>
          {(error || cart.error) && <p className="ll-shop-error" role="alert">{error || t.cartError}</p>}
          {orderLink && <a className="wa-inline ll-cart-wa" data-wa-intent="order" onClick={() => reportWhatsAppOrder('bag')} href={orderLink} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />{t.orderWhatsapp}</a>}
        </div>
      </>}
    </DialogShell>
  );
}

/** The add-to-bag confirmation: the visitor keeps browsing. */
function BagToast() {
  const { ar, toast, dismissToast, setCartOpen, cartOpen } = useStore();
  // Once the bag is open the confirmation has done its job; left up it covers the checkout button.
  useEffect(() => { if (cartOpen && toast) dismissToast(); }, [cartOpen, toast, dismissToast]);
  return (
    <div className={`bag-toast${toast ? ' is-on' : ''}`} role="status" aria-live="polite">
      {toast && <>
        <img src={toast.product.imageSmall} alt="" />
        <p><em>{ar ? toast.product.nameAr : toast.product.name}</em>{toast.sizeName ? `, ${toast.sizeName},` : ''} {ar ? 'في حقيبتك الآن' : 'is in your bag'}.</p>
        <button type="button" onClick={() => { dismissToast(); setCartOpen(true); }}>{ar ? 'عرض الحقيبة' : 'View bag'}</button>
        <button type="button" className="bag-toast__close" aria-label={ar ? 'إغلاق' : 'Close'} onClick={dismissToast}>×</button>
      </>}
    </div>
  );
}

/** The quick-add sheet and the bag. A single modal at a time keeps focus and scroll predictable. */
export default function ShopSheets() {
  const { selectedProduct, cartOpen } = useStore();
  return (
    <>
      {selectedProduct ? <QuickAdd key={selectedProduct.id} product={selectedProduct} /> : cartOpen ? <Bag /> : null}
      <BagToast />
    </>
  );
}
