-- Leads, quotes and bookings get their own permissions. Existing admin roles keep working.
UPDATE roles SET permissions=json_insert(permissions,'$[#]','quotes.view','$[#]','quotes.manage','$[#]','bookings.manage'),version=version+1
WHERE id IN ('superadmin','manager') AND NOT EXISTS (SELECT 1 FROM json_each(roles.permissions) WHERE value='quotes.view');
-- Partner portal roles: subcontractors we give work to, contractors who send work to us.
INSERT OR IGNORE INTO roles(id,name,permissions) VALUES('subcontractor','Subcontractor','["jobs.view","jobs.work","evidence.view","evidence.upload","portal.subcontract"]');
INSERT OR IGNORE INTO roles(id,name,permissions) VALUES('contractor','Contractor','["portal.contract"]');
