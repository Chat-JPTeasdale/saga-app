/**
 * Database initialization script.
 * Creates the roles needed for RLS (visitor + system).
 * RLS policies themselves are defined in the Drizzle schema via pgPolicy().
 *
 * Usage: npx tsx scripts/db-init.ts
 */
import { neon } from "@neondatabase/serverless";

async function main() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		console.error("DATABASE_URL environment variable is required");
		process.exit(1);
	}

	const sql = neon(databaseUrl);

	console.log("Creating roles...");

	// Create the visitor role (used by Hyperdrive visitor connection)
	await sql`
		DO $$
		BEGIN
			IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
				CREATE ROLE authenticated NOLOGIN;
			END IF;
		END
		$$;
	`;

	console.log("  - authenticated role created (or already exists)");

	// Create the system role (used by Hyperdrive system connection)
	await sql`
		DO $$
		BEGIN
			IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN
				CREATE ROLE service_role NOLOGIN;
			END IF;
		END
		$$;
	`;

	console.log("  - service_role role created (or already exists)");

	// Grant basic privileges
	await sql`GRANT USAGE ON SCHEMA public TO authenticated`;
	await sql`GRANT USAGE ON SCHEMA public TO service_role`;

	// The service_role gets full access
	await sql`GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role`;
	await sql`GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role`;
	await sql`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role`;
	await sql`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role`;

	// The authenticated role gets row-level access (RLS policies control what they see)
	await sql`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated`;
	await sql`GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated`;
	await sql`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated`;
	await sql`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE ON SEQUENCES TO authenticated`;

	console.log("Roles and privileges configured successfully.");
}

main().catch((err) => {
	console.error("Failed to initialize database:", err);
	process.exit(1);
});
