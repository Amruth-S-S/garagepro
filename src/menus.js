// icon: a name from components/Icon.jsx. hint: shown on the Home tiles.
export const MENU = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'dashboard', hint: 'Workshop at a glance' },
  { label: 'Masters', icon: 'masters', children: [
    { key: 'organization', label: 'Organization', path: '/organization', icon: 'building', hint: 'Company details and logo' },
    { key: 'employee', label: 'Employee', path: '/employees', icon: 'employee', hint: 'Staff and engineers' },
    { key: 'uom', label: 'UOM', path: '/uom', icon: 'uom', hint: 'Units of measure' },
    { key: 'item', label: 'Item master', path: '/items', icon: 'item', hint: 'Parts, rates and stock' },
    { key: 'customer', label: 'Customer', path: '/customers', icon: 'customer', hint: 'Customers and vehicles' },
  ] },
  { key: 'estimate', label: 'Estimate', path: '/estimates', icon: 'estimate', hint: 'Quotes before the work' },
  { key: 'jobcard', label: 'Job card', path: '/jobcards', icon: 'jobcard', hint: 'Vehicles in service' },
  { key: 'invoice', label: 'Invoice', path: '/invoices', icon: 'invoice', hint: 'GST bills' },
  { key: 'notification', label: 'Notification', path: '/notifications', icon: 'notification', hint: 'Latest updates' },
  { label: 'Report', icon: 'report', children: [
    { key: 'report_jobcard', label: 'Job card report', path: '/reports/jobcard', icon: 'jobcard', hint: 'Jobs by date' },
    { key: 'report_customer', label: 'Customer report', path: '/reports/customer', icon: 'customer', hint: 'Customer list' },
    { key: 'report_vehicle', label: 'Vehicle report', path: '/reports/vehicle', icon: 'car', hint: 'All vehicles' },
    { key: 'report_invoice', label: 'Invoice report', path: '/reports/invoice', icon: 'invoice', hint: 'Sales by date' },
    { key: 'report_gst', label: 'GST report', path: '/reports/gst', icon: 'percent', hint: 'Tax summary' },
  ] },
];
export const LEAVES = MENU.flatMap((m) => m.children || [m]);
export const ADMIN_MENU = { label: 'Users and menu access', path: '/users', icon: 'shield', hint: 'Who sees which menus' };
