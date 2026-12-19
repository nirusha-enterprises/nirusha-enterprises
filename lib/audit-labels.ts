const LABELS: Record<string, string> = {
  "login": "signed in", "login.failed": "failed to sign in:",
  "content.create": "created", "content.save": "saved a draft of", "content.publish": "published", "content.unpublish": "unpublished",
  "content.discard": "discarded the draft of", "content.restore": "restored an older version of", "content.archive": "archived",
  "content.unarchive": "restored from the archive", "content.delete": "deleted", "content.reorder": "changed the order of",
  "media.upload": "uploaded", "media.replace": "replaced the file of", "media.update": "edited the image details of", "media.crop": "cropped", "media.delete": "deleted the image",
  "enquiry.status": "changed the status of the enquiry from", "enquiries.export": "exported enquiries", "newsletter.export": "exported newsletter subscribers",
  "user.create": "added the user", "user.update": "changed the user", "user.delete": "deleted the user", "user.password": "changed their password",
};
export const auditLabel = (action: string) => LABELS[action] ?? action;
