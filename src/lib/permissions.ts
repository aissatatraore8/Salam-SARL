export type PermissionKey =
  | 'manage_users'
  | 'manage_dossiers'
  | 'manage_packages'
  | 'manage_destinations'
  | 'manage_testimonials'
  | 'manage_guides'
  | 'manage_settings';

export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'CONSEILLER' | 'EDITEUR';

export interface PermissionDefinition {
  key: PermissionKey;
  label: string;
  description: string;
}

export const ALL_PERMISSIONS: PermissionDefinition[] = [
  {
    key: 'manage_dossiers',
    label: 'Dossiers & Devis clients',
    description: 'Consulter, changer le statut et supprimer les demandes de devis.',
  },
  {
    key: 'manage_packages',
    label: 'Forfaits Hadj & Oumrah',
    description: 'Créer, modifier et supprimer les offres de pèlerinage.',
  },
  {
    key: 'manage_destinations',
    label: 'Destinations phares',
    description: 'Gérer les cartes de destinations et tarifs affichés.',
  },
  {
    key: 'manage_testimonials',
    label: 'Témoignages clients',
    description: 'Ajouter, éditer ou retirer les avis clients publiés.',
  },
  {
    key: 'manage_guides',
    label: 'Guides pratiques',
    description: 'Gérer les articles et conseils voyageurs.',
  },
  {
    key: 'manage_settings',
    label: 'Fonctionnalités & Paramètres',
    description: 'Activer/désactiver les sections du site et modifier les coordonnées.',
  },
  {
    key: 'manage_users',
    label: 'Utilisateurs & Droits d’accès',
    description: 'Créer des comptes administrateurs et attribuer leurs permissions.',
  },
];

export const ALL_PERMISSION_KEYS: PermissionKey[] = ALL_PERMISSIONS.map((p) => p.key);

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, PermissionKey[]> = {
  SUPER_ADMIN: [...ALL_PERMISSION_KEYS],
  ADMIN: [
    'manage_dossiers',
    'manage_packages',
    'manage_destinations',
    'manage_testimonials',
    'manage_guides',
    'manage_settings',
  ],
  CONSEILLER: ['manage_dossiers'],
  EDITEUR: ['manage_packages', 'manage_destinations', 'manage_testimonials', 'manage_guides'],
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Administrateur',
  ADMIN: 'Administrateur',
  CONSEILLER: 'Conseiller Voyage',
  EDITEUR: 'Éditeur de contenu',
};

export function hasPermission(
  user: { role: string; permissions: unknown },
  permission: PermissionKey
): boolean {
  if (user.role === 'SUPER_ADMIN') return true;
  if (!Array.isArray(user.permissions)) return false;
  return user.permissions.includes(permission);
}
