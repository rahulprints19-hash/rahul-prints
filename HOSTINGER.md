# Deploy Rahul Prints on Hostinger

Use a separate staging subdomain and order store first. The application requires a long-running Node process, Python with PyMuPDF, and durable writable storage. These steps assume a Hostinger Linux VPS with Docker and a TLS reverse proxy. On a managed Node plan, first confirm that it supports a Python subprocess and persistent application storage. Static hosting alone cannot run checkout or process PDFs.

1. Upload the project to a new release directory outside the public web root. Keep the current release, environment file and private order data separate. Before a production cutover, back up the existing data directory (including artifacts and settings) and test restoring it to staging.
2. Build from the project directory with `docker build -t rahul-prints:campus .`. For a build behind a managed TLS proxy, add `--secret id=build_ca,src=/path/to/trusted-ca-bundle.pem` to the build command using the administrator-provided CA bundle. The build mounts it only while installing dependencies. Use a private environment file maintained outside the build context. Set business contact information, admin credentials, notification provider settings and the appropriate Razorpay key pair using the names in `.env.example`. Keep secrets out of Git. For staging, use Razorpay test credentials and `DRY_RUN_NOTIFICATIONS=true`.
3. Start a single staging instance on a free loopback port. The named volume below is exclusively for staging.

   ```sh
   docker run -d --name rahul-prints-staging --restart unless-stopped \
     --env-file /etc/rahul-prints/staging.env -e NODE_ENV=production -e PORT=8000 \
     -e DRY_RUN_NOTIFICATIONS=true -p 127.0.0.1:3100:8000 \
     -v rahul-prints-staging-data:/app/data rahul-prints:campus
   ```

4. Point only the staging subdomain’s HTTPS reverse proxy at that loopback port. Forward the Host and X-Forwarded-Proto headers. Set the proxy request-body limit to cover the server’s configured request limit, including base64 overhead during confirmation. Expose only HTTP(S) through the proxy. Keep the upload store, invoices and environment file private.
5. Check the storefront and `/api/health`. Upload the sample PDF and verify one B/W and one colour page. Review pricing, complete a Razorpay test checkout, download the receipt, sign in at `/admin`, update the test order status and verify it through customer tracking. Restart the staging container and confirm the order and invoice persist. Staff must sign in again after a process restart.
6. After explicit production approval, schedule a cutover, stop writes, back up the current store and point one production instance at the correct persistent data volume. Use the production environment settings and confirm notification delivery. Keep the previous image available for rollback. Never point staging at the production volume. The JSON store is designed for a single process.
