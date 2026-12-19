export const permissionGroups = [
  ['Workspace', [['dashboard.view','View operations overview'],['reports.view','View reports and export jobs'],['team.view','View team profiles']]],
  ['Leads', [['enquiries.view','View leads, pipeline, follow-ups and bookings'],['enquiries.create','Add new leads'],['enquiries.edit','Edit leads and move them between stages'],['enquiries.delete','Delete leads']]],
  ['Quotes', [['quotes.view','View the Quotes page and quote amounts'],['quotes.manage','Record quotes sent and mark leads won or lost']]],
  ['Bookings', [['bookings.manage','Mark leads as booked and turn them into jobs']]],
  ['Jobs', [['jobs.view','View assigned jobs and schedule'],['jobs.view_all','View all jobs'],['jobs.create','Create jobs'],['jobs.edit','Edit job details, delivery and review'],['jobs.assign','Assign cleaners and subcontractors'],['jobs.work','Update checklist, progress and issues'],['jobs.review','Approve submitted work'],['jobs.delete','Delete jobs']]],
  ...['customers','properties'].map(area=>[area[0].toUpperCase()+area.slice(1), ['view','create','edit','delete'].map(action=>[`${area}.${action}`,`${action[0].toUpperCase()+action.slice(1)} ${area}`])]),
  ['Evidence', [['evidence.view','View private job photographs'],['evidence.upload','Upload job photographs']]],
  ['Locations', [['locations.view','View locations on accessible jobs'],['locations.view_all','View locations on all jobs'],['locations.track','Share own location during assigned work']]],
  ["People",[["cleaners.view","View cleaner directory and availability"],["cleaners.manage","Add and edit cleaner profiles"],["cleaners.sensitive","View and edit onboarding and verification details"]]],
  ["Business development",[["agents.view","View estate-agent outreach"],["agents.manage","Manage estate-agent outreach"]]],
  ["Catalogue",[["catalog.view","View service prices, property types and areas"],["catalog.manage","Manage services, property types and areas"]]],
  ["Finance",[["finance.view","View job prices, payments, costs and profit"],["finance.edit","Edit job prices, costs and record payments"]]],
  ['Partner portals', [['portal.subcontract','Subcontractor portal: see, accept or decline jobs assigned to this account'],['portal.contract','Contractor portal: send job requests to us and track them']]],
  ['Administration', [['users.manage','Activate accounts and assign roles'],['roles.manage','Create and edit role permissions']]],
];
export const permissionKeys = permissionGroups.flatMap(([,items])=>items.map(([key])=>key));
export const portalKeys = ['portal.subcontract','portal.contract'];
export const has = (user,key) => !!user?.owner || (user?.permissions||[]).includes(key);
/** Portal menus follow the role itself, so the owner's full access does not fill the menu with partner screens. */
export const explicit = (user,key) => (user?.permissions||[]).includes(key);
export const pagePermission = {dashboard:'dashboard.view',jobs:'jobs.view',schedule:'jobs.view',team:'team.view',customers:'customers.view',properties:'properties.view',enquiries:'enquiries.view',leads:'enquiries.view',pipeline:'enquiries.view',quotes:'quotes.view',followups:'enquiries.view',bookings:'enquiries.view','lead-reports':'enquiries.view',invoices:'quotes.view',templates:'enquiries.view',evidence:'evidence.view',tracker:'jobs.view',locations:'locations.view','cleaner-map':'cleaners.view',reports:'reports.view',cleaners:'cleaners.view',agents:'agents.view',catalog:'catalog.view',access:'roles.manage','portal-jobs':'portal.subcontract','portal-requests':'portal.contract','portal-new':'portal.contract'};
const work = ['dashboard.view','jobs.view','jobs.work','evidence.view','evidence.upload','locations.track'];
export const defaultRoles = [
  {id:'superadmin',name:'Superadmin',permissions:permissionKeys.filter(p=>!portalKeys.includes(p))},
  {id:'manager',name:'Manager',permissions:permissionKeys.filter(p=>!['users.manage','roles.manage',...portalKeys].includes(p))},
  {id:'supervisor',name:'Supervisor',permissions:[...work,'team.view','jobs.review','locations.view']},
  {id:'cleaner',name:'Cleaner',permissions:work},
  {id:'subcontractor',name:'Subcontractor',permissions:['jobs.view','jobs.work','evidence.view','evidence.upload','portal.subcontract']},
  {id:'contractor',name:'Contractor',permissions:['portal.contract']},
];
