export const PERMISSIONS = {
  "content.edit": "Edit website content and save drafts",
  "content.publish": "Publish, unpublish and delete content",
  "media.manage": "Upload, replace and delete media",
  "enquiries.manage": "View, update and export enquiries",
  "newsletter.manage": "View and export newsletter subscribers",
  "settings.manage": "Edit website settings and SEO",
  "users.manage": "Manage admin users",
  "audit.view": "View the audit log",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ROLES: { key: string; name: string; description: string; permissions: Permission[] }[] = [
  {
    key: "owner",
    name: "Owner",
    description: "Full access, including admin users.",
    permissions: Object.keys(PERMISSIONS) as Permission[],
  },
  {
    key: "publisher",
    name: "Publisher",
    description: "Edits and publishes all website content and media.",
    permissions: ["content.edit", "content.publish", "media.manage", "settings.manage"],
  },
  {
    key: "editor",
    name: "Editor",
    description: "Prepares drafts and uploads media. Cannot publish.",
    permissions: ["content.edit", "media.manage"],
  },
  {
    key: "sales",
    name: "Sales",
    description: "Handles enquiries and newsletter subscribers only.",
    permissions: ["enquiries.manage", "newsletter.manage"],
  },
];
