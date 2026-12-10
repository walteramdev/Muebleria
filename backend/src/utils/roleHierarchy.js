const ROLE_LEVELS = {
  client: 1,
  employee: 2,
  manager: 3,
  admin: 4,
};

const VALID_ROLES = Object.keys(ROLE_LEVELS);
const STAFF_ROLES = ["employee", "manager", "admin"];

const getRoleLevel = (role) => ROLE_LEVELS[role] || 0;

/**
 * Jerarquía estricta:
 * - admin (4): puede gestionar cualquier rol (client, employee, manager, admin)
 * - manager (3): solo puede gestionar roles estrictamente inferiores (client, employee)
 * - employee (2) y client (1): no pueden gestionar cuentas ni legajos ajenos
 */
const canManageTargetRole = (actorRole, targetRole) => {
  const actorLevel = getRoleLevel(actorRole);
  const targetLevel = getRoleLevel(targetRole);

  if (!actorLevel || !targetLevel) {
    return false;
  }

  if (actorRole === "admin") {
    return true;
  }

  if (actorRole === "manager") {
    return actorLevel > targetLevel;
  }

  return false;
};

/**
 * Roles que un actor puede asignar al crear una cuenta desde POST /api/users:
 * - admin: cualquier rol válido
 * - manager: solo client o employee
 */
const canAssignRole = (actorRole, roleToAssign) => {
  if (!VALID_ROLES.includes(roleToAssign)) {
    return false;
  }
  return canManageTargetRole(actorRole, roleToAssign);
};

module.exports = {
  ROLE_LEVELS,
  VALID_ROLES,
  STAFF_ROLES,
  getRoleLevel,
  canManageTargetRole,
  canAssignRole,
};
