export const STUDIO_EMAIL = 'manager.feya@gmail.com';
export const ORDER_QUESTION = {label:'Order questions', order:true, hint:'Tell us which piece you ordered and how we can help.'} as const;
export const ORDER_HELP_HASH = '#order-help';
export const ORDER_HELP_PATH = '/contact' + ORDER_HELP_HASH;
const handoffKey = 'thefeya:order-help';
const numberPattern = /^FEYA-[0-9]{6,9}$/;

export const STUDIO_TOPICS = [
  {label:'Product details & sizing', order:false, hint:'Tell us which design, size or measurements you have in mind.'},
  {label:'Custom design request', order:false, hint:'Tell us which piece you would like to customize.'},
  {label:'Wholesale & group orders', order:false, hint:'Tell us the quantities, designs and event date so we can discuss a quote and any available group discount.'},
  {label:'Press or collaboration', order:false, hint:'Briefly describe your project and how you would like to work with the studio.'},
  {label:'Other question', order:false, hint:'Tell us what you would like to discuss.'},
  ORDER_QUESTION,
  {label:'Order status & tracking', order:true, hint:'Share your order or tracking number and we’ll help you locate your shipment.'},
  {label:'Change or cancel my order', order:true, hint:'Tell us what you would like to change. We’ll check what is still possible.'},
  {label:'Damaged or faulty item', order:true, hint:'Describe the damage or fault. A photo in your email is optional.'},
  {label:'Return or exchange', order:true, hint:'Tell us which item you would like to return or exchange.'},
] as const;

export type StudioTopic = typeof STUDIO_TOPICS[number];

// Only a public display number travels within this tab. Never store the receipt
// link or the buyer's message. The contact page consumes the value once.
export function saveSupportOrderNumber(value: string) {
  try {
    if (numberPattern.test(value)) window.sessionStorage.setItem(handoffKey,value);
    else window.sessionStorage.removeItem(handoffKey);
  } catch { /* Storage can be disabled; a buyer can still type the number. */ }
}

export function takeSupportOrderNumber(): string {
  try {
    const value = window.sessionStorage.getItem(handoffKey) || '';
    window.sessionStorage.removeItem(handoffKey);
    return numberPattern.test(value) ? value : '';
  } catch {
    return '';
  }
}

export function studioEnquiryMailto(topic: StudioTopic | null, orderNumber: string, message: string): string {
  const number = topic?.order ? orderNumber.trim() : '';
  const subject = topic ? 'TheFEYA · ' + topic.label : 'TheFEYA · General enquiry';
  const text = [number && 'Order number: ' + number, message.trim()].filter(Boolean).join('\n\n');
  return 'mailto:' + STUDIO_EMAIL + '?subject=' + encodeURIComponent(subject)
    + '&body=' + encodeURIComponent(text);
}
