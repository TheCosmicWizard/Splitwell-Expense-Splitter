// The API speaks integer paise; people type rupees. Convert only at the edges.
export const toPaise = (rupees) => Math.round(parseFloat(rupees) * 100);

const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const formatINR = (paise) => fmt.format(paise / 100);
