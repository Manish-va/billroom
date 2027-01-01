# Billroom

Billroom stores purchases, products, payments, and their attachments in one shared workspace. It runs locally with Python 3.12 or newer and SQLite from the Python standard library.

## Start the workspace

```powershell
python server.py
```

Open [Billroom](http://127.0.0.1:8000) and create an account with an emailed verification code. The first account owns **Robotics**. The workspace button in the sidebar switches between **Personal**, **Robotics** if you are a member, and any other shared workspaces you create or join.

**Personal** is visible only to your account. Members of a shared workspace can view its saved purchases and attachments. Only the creator can edit or delete a purchase, and drafts are visible only to their creator. To invite someone, open the workspace menu while in a shared workspace you own, enter their email, and choose **Send invite by email** or **Create invite link**. The link is single-use, expires after 24 hours, and can only be accepted by an account verified at that email. Existing purchases from the original Billroom workspace are grouped under **Robotics**, with the original members retaining access.

### Verification emails

Set `BILLROOM_RESEND_API_KEY` to a Resend sending key and `BILLROOM_EMAIL_FROM` to an address on a verified sending domain, such as `Billroom <receipts@example.com>`. For Render, add both values under the service's **Environment** tab. For local use, add them to the ignored `.env` file. Existing accounts can still sign in before email delivery is configured. [Resend sending domains](https://resend.com/docs/dashboard/domains/introduction)

**Forgot password?** on the sign-in screen sends a single-use reset code to the verified account email. If you created your account before email verification was added, sign in with your current password and choose **Account settings → Verify email for password reset** first. After a password reset, sign in again with the new password. Existing sessions are signed out.

### Workspace Trash

Open the workspace menu in a shared workspace you created and choose **Move to Trash**. Members immediately lose access. For 30 days, you can view the workspace from the **Trash** section or choose **Restore workspace** to give its members access again. After the deadline, the workspace cannot be recovered. Billroom removes its records and attachments during scheduled cleanup when the service is running. Personal workspaces stay available.

On **Purchases**, tick the saved records you want to export. **Create Excel** downloads a workbook with Purchases, Items, and Payments sheets. **Create payment PDF** downloads the reimbursement status and balance for the selected purchases, followed by copies of any attached payment receipts. Use the reimbursement filter and the header checkbox to select visible purchases with the status you want.

Purchases, Products, and Payments show 10 rows per page. The Purchases header checkbox selects rows on the current page. Selections carry across pages for Excel and PDF exports.

The database and attached files are stored in `.billroom/billroom.sqlite3`. Stop the server before copying the database for a backup. Use `--data-dir` to choose a different storage directory or `--port` to change the port.

The built-in server listens on this PC. Access from other devices requires a separately configured HTTPS host or reverse proxy. When using a trusted HTTPS proxy on the same PC, preserve the public Host header and set `BILLROOM_PUBLIC_HOST` to the public host and `BILLROOM_SECURE_COOKIE=1` before starting Billroom.

## Receive bill files by QR code

Install the QR package with `python -m pip install -r requirements.txt`. In a purchase form, select **Receive via QR** under the attachment type you want. Scan the code with the other device or copy the upload link. The link accepts one batch of up to five files, expires after 10 minutes, and gives the sender access only to the upload form. Back on the PC, review the received files and save the purchase.

For a phone on the same trusted Wi-Fi, run `ipconfig`, find the IPv4 address of the Wi-Fi adapter, and start Billroom with `python server.py --lan-ip YOUR_WIFI_IPV4_ADDRESS`. The PC dashboard stays at `http://127.0.0.1:8000`. Billroom opens a separate upload-only HTTP listener on the Wi-Fi address. Windows Firewall may need to allow connections to port 8000 on the private network. For devices outside the local network, configure the HTTPS host described above. Billroom uses that HTTPS address in the QR code when it is configured.

## Receipt autofill

Billroom checks new bill attachments from the file picker, the receipt scanner, and QR uploads. Clear English photos and PDFs of shop receipts, online order invoices, and ride or delivery bills can fill the purchase form using browser-based text recognition. Billroom shows missing merchant names and purchase dates as **Unknown**. You can save the bill with those fields blank and edit them later. Billroom returns a message when it cannot recognize a purchase bill. Product photos, payment receipts, and manual purchases follow their own workflows.

Billroom optimizes large JPEG, PNG, and BMP images when the browser can produce a smaller copy. This applies to bill photos, product photos, payment screenshots, and QR uploads. Check **Keep original images** before selecting files on the desktop, or before sending them from the QR upload page. PDFs are kept as uploaded. Use **View** to open an attachment, and **Open PDF** to view a PDF in its own tab. The 8 MB per-file limit applies after any image optimization.

Browser-based reading requires no API key. For optional OpenAI analysis on a local server, set `OPENAI_API_KEY` in `.env` and restart Billroom. For the hosted site, set it under the Render service's **Environment** settings and redeploy. The default model is [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra). Set `BILLROOM_RECEIPT_MODEL` to select another model with image, PDF, and structured-output support.

With OpenAI analysis enabled, Billroom sends selected bills and payment receipts to OpenAI for classification and extraction.

In **Add purchase → Upload bills**, select up to 20 photos or PDFs from your device. Each file starts as a separate bill. Give files the same bill number in **Group bill files** when they are pages of one bill. Review the bills in order and save each as a purchase or a draft, or skip it. To add pages to a purchase you are already editing, upload them from its **Details** tab.

Both upload and manual entry lead to editable Details, Items, and Payment sections. Attach an optional payment screenshot or PDF on **Details**, or use the QR option on **Payment**. When OpenAI is configured, Billroom automatically suggests details from completed payments such as PhonePe or other UPI transactions. Billroom compares the payment amount to the bill total minus other recorded payments, including any partial payments. Choose **Confirm payment** to record the amount. An overpayment asks for separate confirmation.

Purchases default to **Not reimbursed**. Use **Payment → Reimbursement status** to change a purchase to **Reimbursed** or back to **Not reimbursed**. Billroom treats new uploaded bills as paid when calculating balances until you record a payment amount, which then determines the balance. Reimbursement status is tracked separately.

After reading a bill with physical items, Billroom offers an optional product photo step. Choose **Skip** to continue immediately. Ride, courier, and other service rows bypass that prompt. For an undocumented purchase, choose **No bill available** to add a product photo or proof of payment, or skip both.

## Move records from the browser-only version

Open the original `index.html` directly in the browser where you created the records. Select your profile at the bottom of the sidebar and choose **Download browser backup**. Then open the server URL, sign in, and choose **Import browser backup** in **Account settings**. Imported records show your signed-in account as the uploader. The built-in demo records are excluded.

## Host on Supabase Free and Render Free

Create a Supabase Free project and a private Storage bucket named `billroom-files`. From the database **Connect** dialog, use the session-pooler PostgreSQL connection string. From Storage settings, enable S3 and generate server-side S3 credentials. Put the connection string, S3 endpoint, region, access key and secret in the corresponding fields of the ignored `.env` file. The Render and Supabase account API tokens are optional provisioning credentials and are separate from the runtime settings. [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Supabase S3 settings](https://supabase.com/docs/guides/storage/s3/authentication)

To copy an existing workspace, install `requirements-cloud.txt` and run `python migrate_cloud.py` before creating an account on the hosted site. It copies local user accounts, purchases, drafts, and attachments into an empty cloud workspace. Users sign in with their existing Billroom passwords. Sessions and upload links expire at cutover. Leave the local SQLite file as a backup.

Create a Render Blueprint from `render.yaml` in a linked private Git repository. Select the Free web service and enter the six runtime values prompted by Render, including `BILLROOM_SETUP_TOKEN` from `.env`. The bucket name is set in the Blueprint. Never commit the credentials file. Open the Render service URL over HTTPS. An empty workspace uses the setup code for its first owner registration. A migrated workspace already has its original owner. [Render Blueprint settings](https://render.com/docs/blueprint-spec#prompting-for-secret-values)

For manual Web Service setup, use `pip install -r requirements.txt` as the build command and `python server.py` as the start command. Set the bucket name along with the other runtime values. Billroom detects Render and selects cloud storage automatically.

The free web service sleeps after 15 minutes without traffic. PostgreSQL and private Storage hold the data when Render sleeps. Supabase Free can pause an inactive project after one week. [Render Free limits](https://render.com/docs/free) · [Supabase Free limits](https://supabase.com/pricing)
