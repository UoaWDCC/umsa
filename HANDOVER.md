# Admin handover

Initial owner: `umsa@projects.wdcc.co.nz`. Use the existing login; share the password separately.

1. Open `/admin/admin-adder` and enter each incoming committee member’s own email. Tick their sections, then use **Send invitation** or **Create invite link**. Share a copied link privately.
2. Each person opens their invitation link and chooses their own password at `/create-admin-account`. The link expires after seven days and works once.
3. To appoint a new owner, open **Manage access**, choose **Owner**, and confirm. Owners can manage all content and other admins.
4. Check that the new owner can log in before removing the old account. The final owner cannot be deleted or demoted.

Ordinary admins can edit only their assigned sections and cannot invite, promote or remove admins. Owners can change these permissions later. Unused invitations can be revoked from the accounts page.

Invitation emails require a working `RESEND_API_KEY`, verified `CONTACT_FROM_EMAIL`, and `CLIENT_ORIGIN` set to the live website URL on the server. These settings and passwords should not be committed. Local email delivery still needs the sender configured; **Create invite link** works without email setup.

Deploy this branch before relying on these permissions on the live website. The initial owner role is stored in the shared database. Existing admins keep their content access until an owner changes it, and do not have account-management access.

## Updating club details

Use **Signup & contact** in the CMS to change the official contact email, social links and yearly membership form. The membership link is shared by the navigation, signup page and About-page Join button. The contact email is also the recipient for website enquiries. Email delivery still needs the server sender settings above.

Use **Site settings → Branding** to set the club year, colours and logos. Category and area renames also update the existing records. Options that are still in use cannot be removed until those records are moved. Event dates and times use Auckland time; an optional end time keeps an event current until it finishes. Without an end time, it remains current until the end of its Auckland date.

When email sending is not configured, the public contact page provides a direct email link. Invitations can still be shared using **Create invite link**. Set a verified sender in the deployment environment before enabling website email delivery.
