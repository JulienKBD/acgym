import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`demandes_essai\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`prenom\` text NOT NULL,
  	\`telephone\` text NOT NULL,
  	\`email\` text,
  	\`creneau\` text NOT NULL,
  	\`objectif\` text,
  	\`statut\` text DEFAULT 'reserve' NOT NULL,
  	\`notes\` text,
  	\`consentement\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`demandes_essai_telephone_idx\` ON \`demandes_essai\` (\`telephone\`);`)
  await db.run(sql`CREATE INDEX \`demandes_essai_creneau_idx\` ON \`demandes_essai\` (\`creneau\`);`)
  await db.run(sql`CREATE INDEX \`demandes_essai_statut_idx\` ON \`demandes_essai\` (\`statut\`);`)
  await db.run(sql`CREATE INDEX \`demandes_essai_updated_at_idx\` ON \`demandes_essai\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`demandes_essai_created_at_idx\` ON \`demandes_essai\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`messages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`prenom\` text NOT NULL,
  	\`reponse\` text NOT NULL,
  	\`message\` text NOT NULL,
  	\`traite\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`messages_updated_at_idx\` ON \`messages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`messages_created_at_idx\` ON \`messages\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`cours\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`nom\` text,
  	\`type_id\` integer,
  	\`jour\` text,
  	\`debut\` text,
  	\`fin\` text,
  	\`coach_id\` integer,
  	\`niveau\` text DEFAULT 'tous',
  	\`description\` text,
  	\`rang\` numeric,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`type_id\`) REFERENCES \`types_cours\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`coach_id\`) REFERENCES \`coachs\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`cours_type_idx\` ON \`cours\` (\`type_id\`);`)
  await db.run(sql`CREATE INDEX \`cours_coach_idx\` ON \`cours\` (\`coach_id\`);`)
  await db.run(sql`CREATE INDEX \`cours_rang_idx\` ON \`cours\` (\`rang\`);`)
  await db.run(sql`CREATE INDEX \`cours_updated_at_idx\` ON \`cours\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`cours_created_at_idx\` ON \`cours\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`cours__status_idx\` ON \`cours\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_cours_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_nom\` text,
  	\`version_type_id\` integer,
  	\`version_jour\` text,
  	\`version_debut\` text,
  	\`version_fin\` text,
  	\`version_coach_id\` integer,
  	\`version_niveau\` text DEFAULT 'tous',
  	\`version_description\` text,
  	\`version_rang\` numeric,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`cours\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_type_id\`) REFERENCES \`types_cours\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_coach_id\`) REFERENCES \`coachs\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_cours_v_parent_idx\` ON \`_cours_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_version_version_type_idx\` ON \`_cours_v\` (\`version_type_id\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_version_version_coach_idx\` ON \`_cours_v\` (\`version_coach_id\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_version_version_rang_idx\` ON \`_cours_v\` (\`version_rang\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_version_version_updated_at_idx\` ON \`_cours_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_version_version_created_at_idx\` ON \`_cours_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_version_version__status_idx\` ON \`_cours_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_created_at_idx\` ON \`_cours_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_updated_at_idx\` ON \`_cours_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_cours_v_latest_idx\` ON \`_cours_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`types_cours\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`nom\` text NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`types_cours__order_idx\` ON \`types_cours\` (\`_order\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`types_cours_nom_idx\` ON \`types_cours\` (\`nom\`);`)
  await db.run(sql`CREATE INDEX \`types_cours_updated_at_idx\` ON \`types_cours\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`types_cours_created_at_idx\` ON \`types_cours\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`fermetures\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`motif\` text NOT NULL,
  	\`debut\` text NOT NULL,
  	\`fin\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`fermetures_updated_at_idx\` ON \`fermetures\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`fermetures_created_at_idx\` ON \`fermetures\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`_fermetures_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_motif\` text NOT NULL,
  	\`version_debut\` text NOT NULL,
  	\`version_fin\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`fermetures\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_fermetures_v_parent_idx\` ON \`_fermetures_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_fermetures_v_version_version_updated_at_idx\` ON \`_fermetures_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_fermetures_v_version_version_created_at_idx\` ON \`_fermetures_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_fermetures_v_created_at_idx\` ON \`_fermetures_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_fermetures_v_updated_at_idx\` ON \`_fermetures_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`formules_avantages\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`texte\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`formules\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`formules_avantages_order_idx\` ON \`formules_avantages\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`formules_avantages_parent_id_idx\` ON \`formules_avantages\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`formules\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`nom\` text,
  	\`prix\` numeric,
  	\`unite\` text DEFAULT 'mois',
  	\`prix_parrainage\` numeric,
  	\`engagement\` text DEFAULT 'sans-objet',
  	\`mise_en_avant\` integer DEFAULT false,
  	\`badge\` text,
  	\`conditions\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`formules__order_idx\` ON \`formules\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`formules_updated_at_idx\` ON \`formules\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`formules_created_at_idx\` ON \`formules\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`formules__status_idx\` ON \`formules\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_formules_v_version_avantages\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`texte\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_formules_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_formules_v_version_avantages_order_idx\` ON \`_formules_v_version_avantages\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_version_avantages_parent_id_idx\` ON \`_formules_v_version_avantages\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_formules_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version__order\` text,
  	\`version_nom\` text,
  	\`version_prix\` numeric,
  	\`version_unite\` text DEFAULT 'mois',
  	\`version_prix_parrainage\` numeric,
  	\`version_engagement\` text DEFAULT 'sans-objet',
  	\`version_mise_en_avant\` integer DEFAULT false,
  	\`version_badge\` text,
  	\`version_conditions\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`formules\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_formules_v_parent_idx\` ON \`_formules_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_version_version__order_idx\` ON \`_formules_v\` (\`version__order\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_version_version_updated_at_idx\` ON \`_formules_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_version_version_created_at_idx\` ON \`_formules_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_version_version__status_idx\` ON \`_formules_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_created_at_idx\` ON \`_formules_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_updated_at_idx\` ON \`_formules_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_formules_v_latest_idx\` ON \`_formules_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`avis\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`prenom\` text,
  	\`note\` numeric,
  	\`texte\` text,
  	\`resultat\` text,
  	\`source\` text,
  	\`date\` text,
  	\`photo_id\` integer,
  	\`mis_en_avant\` integer DEFAULT false,
  	\`accord\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`avis__order_idx\` ON \`avis\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`avis_photo_idx\` ON \`avis\` (\`photo_id\`);`)
  await db.run(sql`CREATE INDEX \`avis_updated_at_idx\` ON \`avis\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`avis_created_at_idx\` ON \`avis\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`avis__status_idx\` ON \`avis\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_avis_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version__order\` text,
  	\`version_prenom\` text,
  	\`version_note\` numeric,
  	\`version_texte\` text,
  	\`version_resultat\` text,
  	\`version_source\` text,
  	\`version_date\` text,
  	\`version_photo_id\` integer,
  	\`version_mis_en_avant\` integer DEFAULT false,
  	\`version_accord\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`avis\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_avis_v_parent_idx\` ON \`_avis_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_version_version__order_idx\` ON \`_avis_v\` (\`version__order\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_version_version_photo_idx\` ON \`_avis_v\` (\`version_photo_id\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_version_version_updated_at_idx\` ON \`_avis_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_version_version_created_at_idx\` ON \`_avis_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_version_version__status_idx\` ON \`_avis_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_created_at_idx\` ON \`_avis_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_updated_at_idx\` ON \`_avis_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_avis_v_latest_idx\` ON \`_avis_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`faq_pages\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`faq\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`faq_pages_order_idx\` ON \`faq_pages\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`faq_pages_parent_idx\` ON \`faq_pages\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`faq\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`question\` text,
  	\`reponse\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`faq__order_idx\` ON \`faq\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`faq_updated_at_idx\` ON \`faq\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`faq_created_at_idx\` ON \`faq\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`faq__status_idx\` ON \`faq\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_faq_v_version_pages\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_faq_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_faq_v_version_pages_order_idx\` ON \`_faq_v_version_pages\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_version_pages_parent_idx\` ON \`_faq_v_version_pages\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_faq_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version__order\` text,
  	\`version_question\` text,
  	\`version_reponse\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`faq\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_faq_v_parent_idx\` ON \`_faq_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_version_version__order_idx\` ON \`_faq_v\` (\`version__order\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_version_version_updated_at_idx\` ON \`_faq_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_version_version_created_at_idx\` ON \`_faq_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_version_version__status_idx\` ON \`_faq_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_created_at_idx\` ON \`_faq_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_updated_at_idx\` ON \`_faq_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_v_latest_idx\` ON \`_faq_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`coachs\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`nom\` text,
  	\`photo_id\` integer,
  	\`bio\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`coachs__order_idx\` ON \`coachs\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`coachs_photo_idx\` ON \`coachs\` (\`photo_id\`);`)
  await db.run(sql`CREATE INDEX \`coachs_updated_at_idx\` ON \`coachs\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`coachs_created_at_idx\` ON \`coachs\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`coachs__status_idx\` ON \`coachs\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`coachs_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`coachs\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`coachs_texts_order_parent\` ON \`coachs_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_coachs_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version__order\` text,
  	\`version_nom\` text,
  	\`version_photo_id\` integer,
  	\`version_bio\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`coachs\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_coachs_v_parent_idx\` ON \`_coachs_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_version_version__order_idx\` ON \`_coachs_v\` (\`version__order\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_version_version_photo_idx\` ON \`_coachs_v\` (\`version_photo_id\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_version_version_updated_at_idx\` ON \`_coachs_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_version_version_created_at_idx\` ON \`_coachs_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_version_version__status_idx\` ON \`_coachs_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_created_at_idx\` ON \`_coachs_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_updated_at_idx\` ON \`_coachs_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_coachs_v_latest_idx\` ON \`_coachs_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_coachs_v_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_coachs_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_coachs_v_texts_order_parent\` ON \`_coachs_v_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`articles\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`titre\` text,
  	\`extrait\` text,
  	\`couverture_id\` integer,
  	\`contenu\` text,
  	\`slug\` text,
  	\`categorie_id\` integer,
  	\`date\` text,
  	\`auteur\` text DEFAULT 'L’équipe AC GYM',
  	\`mis_en_avant\` integer DEFAULT false,
  	\`seo_titre\` text,
  	\`seo_description\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`couverture_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`categorie_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`articles_couverture_idx\` ON \`articles\` (\`couverture_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`articles_slug_idx\` ON \`articles\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`articles_categorie_idx\` ON \`articles\` (\`categorie_id\`);`)
  await db.run(sql`CREATE INDEX \`articles_updated_at_idx\` ON \`articles\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`articles_created_at_idx\` ON \`articles\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`articles__status_idx\` ON \`articles\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_articles_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_titre\` text,
  	\`version_extrait\` text,
  	\`version_couverture_id\` integer,
  	\`version_contenu\` text,
  	\`version_slug\` text,
  	\`version_categorie_id\` integer,
  	\`version_date\` text,
  	\`version_auteur\` text DEFAULT 'L’équipe AC GYM',
  	\`version_mis_en_avant\` integer DEFAULT false,
  	\`version_seo_titre\` text,
  	\`version_seo_description\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`articles\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_couverture_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_categorie_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_articles_v_parent_idx\` ON \`_articles_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_version_version_couverture_idx\` ON \`_articles_v\` (\`version_couverture_id\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_version_version_slug_idx\` ON \`_articles_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_version_version_categorie_idx\` ON \`_articles_v\` (\`version_categorie_id\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_version_version_updated_at_idx\` ON \`_articles_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_version_version_created_at_idx\` ON \`_articles_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_version_version__status_idx\` ON \`_articles_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_created_at_idx\` ON \`_articles_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_updated_at_idx\` ON \`_articles_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_articles_v_latest_idx\` ON \`_articles_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`categories\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_order\` text,
  	\`nom\` text NOT NULL,
  	\`slug\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`categories__order_idx\` ON \`categories\` (\`_order\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`categories_slug_idx\` ON \`categories\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`categories_updated_at_idx\` ON \`categories\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`categories_created_at_idx\` ON \`categories\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`medias\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alt\` text NOT NULL,
  	\`cadrage\` text DEFAULT 'centre' NOT NULL,
  	\`version\` text,
  	\`_objectkey\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`url\` text,
  	\`thumbnail_u_r_l\` text,
  	\`filename\` text,
  	\`mime_type\` text,
  	\`filesize\` numeric,
  	\`width\` numeric,
  	\`height\` numeric
  );
  `)
  await db.run(sql`CREATE INDEX \`medias_updated_at_idx\` ON \`medias\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`medias_created_at_idx\` ON \`medias\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`medias_filename_idx\` ON \`medias\` (\`filename\`);`)
  await db.run(sql`CREATE TABLE \`videos\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`titre\` text NOT NULL,
  	\`version\` text,
  	\`_objectkey\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`url\` text,
  	\`thumbnail_u_r_l\` text,
  	\`filename\` text,
  	\`mime_type\` text,
  	\`filesize\` numeric,
  	\`width\` numeric,
  	\`height\` numeric,
  	\`focal_x\` numeric,
  	\`focal_y\` numeric
  );
  `)
  await db.run(sql`CREATE INDEX \`videos_updated_at_idx\` ON \`videos\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`videos_created_at_idx\` ON \`videos\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`videos_filename_idx\` ON \`videos\` (\`filename\`);`)
  await db.run(sql`CREATE TABLE \`utilisateurs_sessions\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`created_at\` text,
  	\`expires_at\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`utilisateurs\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`utilisateurs_sessions_order_idx\` ON \`utilisateurs_sessions\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`utilisateurs_sessions_parent_id_idx\` ON \`utilisateurs_sessions\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`utilisateurs\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`role\` text DEFAULT 'accueil' NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`email\` text NOT NULL,
  	\`reset_password_token\` text,
  	\`reset_password_expiration\` text,
  	\`salt\` text,
  	\`hash\` text,
  	\`reset_password_requested_at\` text,
  	\`login_attempts\` numeric DEFAULT 0,
  	\`lock_until\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`utilisateurs_updated_at_idx\` ON \`utilisateurs\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`utilisateurs_created_at_idx\` ON \`utilisateurs\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`utilisateurs_email_idx\` ON \`utilisateurs\` (\`email\`);`)
  await db.run(sql`CREATE TABLE \`mesures\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`jour\` text NOT NULL,
  	\`evenement\` text NOT NULL,
  	\`emplacement\` text DEFAULT '',
  	\`nombre\` numeric NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`mesures_updated_at_idx\` ON \`mesures\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`mesures_created_at_idx\` ON \`mesures\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`jour_evenement_emplacement_idx\` ON \`mesures\` (\`jour\`,\`evenement\`,\`emplacement\`);`)
  await db.run(sql`CREATE TABLE \`payload_kv\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text NOT NULL,
  	\`data\` text NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`payload_kv_key_idx\` ON \`payload_kv\` (\`key\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`global_slug\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_global_slug_idx\` ON \`payload_locked_documents\` (\`global_slug\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_updated_at_idx\` ON \`payload_locked_documents\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_created_at_idx\` ON \`payload_locked_documents\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`demandes_essai_id\` integer,
  	\`messages_id\` integer,
  	\`cours_id\` integer,
  	\`types_cours_id\` integer,
  	\`fermetures_id\` integer,
  	\`formules_id\` integer,
  	\`avis_id\` integer,
  	\`faq_id\` integer,
  	\`coachs_id\` integer,
  	\`articles_id\` integer,
  	\`categories_id\` integer,
  	\`medias_id\` integer,
  	\`videos_id\` integer,
  	\`utilisateurs_id\` integer,
  	\`mesures_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`demandes_essai_id\`) REFERENCES \`demandes_essai\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`messages_id\`) REFERENCES \`messages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`cours_id\`) REFERENCES \`cours\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`types_cours_id\`) REFERENCES \`types_cours\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`fermetures_id\`) REFERENCES \`fermetures\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`formules_id\`) REFERENCES \`formules\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`avis_id\`) REFERENCES \`avis\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`faq_id\`) REFERENCES \`faq\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`coachs_id\`) REFERENCES \`coachs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`articles_id\`) REFERENCES \`articles\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`categories_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`medias_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`videos_id\`) REFERENCES \`videos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`utilisateurs_id\`) REFERENCES \`utilisateurs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`mesures_id\`) REFERENCES \`mesures\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_demandes_essai_id_idx\` ON \`payload_locked_documents_rels\` (\`demandes_essai_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_messages_id_idx\` ON \`payload_locked_documents_rels\` (\`messages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_cours_id_idx\` ON \`payload_locked_documents_rels\` (\`cours_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_types_cours_id_idx\` ON \`payload_locked_documents_rels\` (\`types_cours_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_fermetures_id_idx\` ON \`payload_locked_documents_rels\` (\`fermetures_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_formules_id_idx\` ON \`payload_locked_documents_rels\` (\`formules_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_avis_id_idx\` ON \`payload_locked_documents_rels\` (\`avis_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_faq_id_idx\` ON \`payload_locked_documents_rels\` (\`faq_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_coachs_id_idx\` ON \`payload_locked_documents_rels\` (\`coachs_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_articles_id_idx\` ON \`payload_locked_documents_rels\` (\`articles_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_categories_id_idx\` ON \`payload_locked_documents_rels\` (\`categories_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_medias_id_idx\` ON \`payload_locked_documents_rels\` (\`medias_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_videos_id_idx\` ON \`payload_locked_documents_rels\` (\`videos_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_utilisateurs_id_idx\` ON \`payload_locked_documents_rels\` (\`utilisateurs_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_mesures_id_idx\` ON \`payload_locked_documents_rels\` (\`mesures_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text,
  	\`value\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_key_idx\` ON \`payload_preferences\` (\`key\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_updated_at_idx\` ON \`payload_preferences\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_created_at_idx\` ON \`payload_preferences\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`utilisateurs_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_preferences\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`utilisateurs_id\`) REFERENCES \`utilisateurs\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_order_idx\` ON \`payload_preferences_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_parent_idx\` ON \`payload_preferences_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_path_idx\` ON \`payload_preferences_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_utilisateurs_id_idx\` ON \`payload_preferences_rels\` (\`utilisateurs_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_migrations\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text,
  	\`batch\` numeric,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_migrations_updated_at_idx\` ON \`payload_migrations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_migrations_created_at_idx\` ON \`payload_migrations\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`creneaux_essai_plages_jours\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` text NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`creneaux_essai_plages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`creneaux_essai_plages_jours_order_idx\` ON \`creneaux_essai_plages_jours\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`creneaux_essai_plages_jours_parent_idx\` ON \`creneaux_essai_plages_jours\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`creneaux_essai_plages\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`premier\` text NOT NULL,
  	\`dernier\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`creneaux_essai\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`creneaux_essai_plages_order_idx\` ON \`creneaux_essai_plages\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`creneaux_essai_plages_parent_id_idx\` ON \`creneaux_essai_plages\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`creneaux_essai\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`intervalle\` numeric DEFAULT 30 NOT NULL,
  	\`duree\` numeric DEFAULT 90 NOT NULL,
  	\`places\` numeric DEFAULT 1 NOT NULL,
  	\`delai_minimum\` numeric DEFAULT 4 NOT NULL,
  	\`jours_max\` numeric DEFAULT 30 NOT NULL,
  	\`email_notification\` text,
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE TABLE \`creneaux_essai_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`creneaux_essai\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`creneaux_essai_texts_order_parent\` ON \`creneaux_essai_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_creneaux_essai_v_version_plages_jours\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_creneaux_essai_v_version_plages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_version_plages_jours_order_idx\` ON \`_creneaux_essai_v_version_plages_jours\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_version_plages_jours_parent_idx\` ON \`_creneaux_essai_v_version_plages_jours\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_creneaux_essai_v_version_plages\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`premier\` text NOT NULL,
  	\`dernier\` text NOT NULL,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_creneaux_essai_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_version_plages_order_idx\` ON \`_creneaux_essai_v_version_plages\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_version_plages_parent_id_idx\` ON \`_creneaux_essai_v_version_plages\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_creneaux_essai_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_intervalle\` numeric DEFAULT 30 NOT NULL,
  	\`version_duree\` numeric DEFAULT 90 NOT NULL,
  	\`version_places\` numeric DEFAULT 1 NOT NULL,
  	\`version_delai_minimum\` numeric DEFAULT 4 NOT NULL,
  	\`version_jours_max\` numeric DEFAULT 30 NOT NULL,
  	\`version_email_notification\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_created_at_idx\` ON \`_creneaux_essai_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_updated_at_idx\` ON \`_creneaux_essai_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_creneaux_essai_v_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_creneaux_essai_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_creneaux_essai_v_texts_order_parent\` ON \`_creneaux_essai_v_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`bandeau_promo\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`actif\` integer DEFAULT false,
  	\`texte\` text,
  	\`lien\` text,
  	\`debut\` text,
  	\`fin\` text,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`bandeau_promo__status_idx\` ON \`bandeau_promo\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_bandeau_promo_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_actif\` integer DEFAULT false,
  	\`version_texte\` text,
  	\`version_lien\` text,
  	\`version_debut\` text,
  	\`version_fin\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer
  );
  `)
  await db.run(sql`CREATE INDEX \`_bandeau_promo_v_version_version__status_idx\` ON \`_bandeau_promo_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_bandeau_promo_v_created_at_idx\` ON \`_bandeau_promo_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_bandeau_promo_v_updated_at_idx\` ON \`_bandeau_promo_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_bandeau_promo_v_latest_idx\` ON \`_bandeau_promo_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`accueil_chiffres\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`valeur\` text,
  	\`libelle\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`accueil\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`accueil_chiffres_order_idx\` ON \`accueil_chiffres\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`accueil_chiffres_parent_id_idx\` ON \`accueil_chiffres\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`accueil_objectifs\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`titre\` text,
  	\`texte\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`accueil\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`accueil_objectifs_order_idx\` ON \`accueil_objectifs\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`accueil_objectifs_parent_id_idx\` ON \`accueil_objectifs\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`accueil_etapes\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`titre\` text,
  	\`texte\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`accueil\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`accueil_etapes_order_idx\` ON \`accueil_etapes\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`accueil_etapes_parent_id_idx\` ON \`accueil_etapes\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`accueil\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`titre\` text,
  	\`titre_accent\` text,
  	\`sous_titre\` text,
  	\`photo_id\` integer,
  	\`sections_chiffres\` integer DEFAULT true,
  	\`sections_objectifs\` integer DEFAULT true,
  	\`sections_zones\` integer DEFAULT true,
  	\`sections_etapes\` integer DEFAULT true,
  	\`sections_avis\` integer DEFAULT true,
  	\`sections_formules\` integer DEFAULT true,
  	\`sections_equipe\` integer DEFAULT true,
  	\`sections_faq\` integer DEFAULT true,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`accueil_photo_idx\` ON \`accueil\` (\`photo_id\`);`)
  await db.run(sql`CREATE INDEX \`accueil__status_idx\` ON \`accueil\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_accueil_v_version_chiffres\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`valeur\` text,
  	\`libelle\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_accueil_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_chiffres_order_idx\` ON \`_accueil_v_version_chiffres\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_chiffres_parent_id_idx\` ON \`_accueil_v_version_chiffres\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_accueil_v_version_objectifs\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`titre\` text,
  	\`texte\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_accueil_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_objectifs_order_idx\` ON \`_accueil_v_version_objectifs\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_objectifs_parent_id_idx\` ON \`_accueil_v_version_objectifs\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_accueil_v_version_etapes\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`titre\` text,
  	\`texte\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_accueil_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_etapes_order_idx\` ON \`_accueil_v_version_etapes\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_etapes_parent_id_idx\` ON \`_accueil_v_version_etapes\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_accueil_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_titre\` text,
  	\`version_titre_accent\` text,
  	\`version_sous_titre\` text,
  	\`version_photo_id\` integer,
  	\`version_sections_chiffres\` integer DEFAULT true,
  	\`version_sections_objectifs\` integer DEFAULT true,
  	\`version_sections_zones\` integer DEFAULT true,
  	\`version_sections_etapes\` integer DEFAULT true,
  	\`version_sections_avis\` integer DEFAULT true,
  	\`version_sections_formules\` integer DEFAULT true,
  	\`version_sections_equipe\` integer DEFAULT true,
  	\`version_sections_faq\` integer DEFAULT true,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`version_photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_version_photo_idx\` ON \`_accueil_v\` (\`version_photo_id\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_version_version__status_idx\` ON \`_accueil_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_created_at_idx\` ON \`_accueil_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_updated_at_idx\` ON \`_accueil_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_accueil_v_latest_idx\` ON \`_accueil_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`la_salle_zones\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`nom\` text,
  	\`description\` text,
  	\`photo_id\` integer,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`la_salle\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`la_salle_zones_order_idx\` ON \`la_salle_zones\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`la_salle_zones_parent_id_idx\` ON \`la_salle_zones\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`la_salle_zones_photo_idx\` ON \`la_salle_zones\` (\`photo_id\`);`)
  await db.run(sql`CREATE TABLE \`la_salle\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`presentation\` text,
  	\`video_id\` integer,
  	\`affiche_id\` integer,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`video_id\`) REFERENCES \`videos\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`affiche_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`la_salle_video_idx\` ON \`la_salle\` (\`video_id\`);`)
  await db.run(sql`CREATE INDEX \`la_salle_affiche_idx\` ON \`la_salle\` (\`affiche_id\`);`)
  await db.run(sql`CREATE INDEX \`la_salle__status_idx\` ON \`la_salle\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`la_salle_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`la_salle\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`la_salle_texts_order_parent\` ON \`la_salle_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`la_salle_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`medias_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`la_salle\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`medias_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`la_salle_rels_order_idx\` ON \`la_salle_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`la_salle_rels_parent_idx\` ON \`la_salle_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`la_salle_rels_path_idx\` ON \`la_salle_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`la_salle_rels_medias_id_idx\` ON \`la_salle_rels\` (\`medias_id\`);`)
  await db.run(sql`CREATE TABLE \`_la_salle_v_version_zones\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`nom\` text,
  	\`description\` text,
  	\`photo_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_la_salle_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_la_salle_v_version_zones_order_idx\` ON \`_la_salle_v_version_zones\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_version_zones_parent_id_idx\` ON \`_la_salle_v_version_zones\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_version_zones_photo_idx\` ON \`_la_salle_v_version_zones\` (\`photo_id\`);`)
  await db.run(sql`CREATE TABLE \`_la_salle_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_presentation\` text,
  	\`version_video_id\` integer,
  	\`version_affiche_id\` integer,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`version_video_id\`) REFERENCES \`videos\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_affiche_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_la_salle_v_version_version_video_idx\` ON \`_la_salle_v\` (\`version_video_id\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_version_version_affiche_idx\` ON \`_la_salle_v\` (\`version_affiche_id\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_version_version__status_idx\` ON \`_la_salle_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_created_at_idx\` ON \`_la_salle_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_updated_at_idx\` ON \`_la_salle_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_latest_idx\` ON \`_la_salle_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_la_salle_v_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_la_salle_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_la_salle_v_texts_order_parent\` ON \`_la_salle_v_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_la_salle_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`medias_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_la_salle_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`medias_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_la_salle_v_rels_order_idx\` ON \`_la_salle_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_rels_parent_idx\` ON \`_la_salle_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_rels_path_idx\` ON \`_la_salle_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_la_salle_v_rels_medias_id_idx\` ON \`_la_salle_v_rels\` (\`medias_id\`);`)
  await db.run(sql`CREATE TABLE \`infos_club_horaires_jours\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` text NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`infos_club_horaires\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`infos_club_horaires_jours_order_idx\` ON \`infos_club_horaires_jours\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`infos_club_horaires_jours_parent_idx\` ON \`infos_club_horaires_jours\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`infos_club_horaires\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`ouverture\` text,
  	\`fermeture\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`infos_club\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`infos_club_horaires_order_idx\` ON \`infos_club_horaires\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`infos_club_horaires_parent_id_idx\` ON \`infos_club_horaires\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`infos_club\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`rue\` text,
  	\`code_postal\` text,
  	\`ville\` text,
  	\`telephone\` text,
  	\`email\` text,
  	\`note_google\` numeric,
  	\`nombre_avis\` numeric,
  	\`lien_avis\` text,
  	\`facebook\` text,
  	\`instagram\` text,
  	\`itineraire\` text,
  	\`latitude\` numeric,
  	\`longitude\` numeric,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`infos_club__status_idx\` ON \`infos_club\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_infos_club_v_version_horaires_jours\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_infos_club_v_version_horaires\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_infos_club_v_version_horaires_jours_order_idx\` ON \`_infos_club_v_version_horaires_jours\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_infos_club_v_version_horaires_jours_parent_idx\` ON \`_infos_club_v_version_horaires_jours\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_infos_club_v_version_horaires\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`ouverture\` text,
  	\`fermeture\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_infos_club_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_infos_club_v_version_horaires_order_idx\` ON \`_infos_club_v_version_horaires\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_infos_club_v_version_horaires_parent_id_idx\` ON \`_infos_club_v_version_horaires\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_infos_club_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_rue\` text,
  	\`version_code_postal\` text,
  	\`version_ville\` text,
  	\`version_telephone\` text,
  	\`version_email\` text,
  	\`version_note_google\` numeric,
  	\`version_nombre_avis\` numeric,
  	\`version_lien_avis\` text,
  	\`version_facebook\` text,
  	\`version_instagram\` text,
  	\`version_itineraire\` text,
  	\`version_latitude\` numeric,
  	\`version_longitude\` numeric,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer
  );
  `)
  await db.run(sql`CREATE INDEX \`_infos_club_v_version_version__status_idx\` ON \`_infos_club_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_infos_club_v_created_at_idx\` ON \`_infos_club_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_infos_club_v_updated_at_idx\` ON \`_infos_club_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_infos_club_v_latest_idx\` ON \`_infos_club_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`seo\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`titre\` text NOT NULL,
  	\`description\` text NOT NULL,
  	\`image_id\` integer,
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`image_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`seo_image_idx\` ON \`seo\` (\`image_id\`);`)
  await db.run(sql`CREATE TABLE \`_seo_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_titre\` text NOT NULL,
  	\`version_description\` text NOT NULL,
  	\`version_image_id\` integer,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`version_image_id\`) REFERENCES \`medias\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_seo_v_version_version_image_idx\` ON \`_seo_v\` (\`version_image_id\`);`)
  await db.run(sql`CREATE INDEX \`_seo_v_created_at_idx\` ON \`_seo_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_seo_v_updated_at_idx\` ON \`_seo_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`pages_legales\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`raison_sociale\` text,
  	\`forme_juridique\` text,
  	\`siege\` text,
  	\`siret\` text,
  	\`registre\` text,
  	\`directeur\` text,
  	\`tva\` text,
  	\`mediateur\` text,
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE TABLE \`_pages_legales_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_raison_sociale\` text,
  	\`version_forme_juridique\` text,
  	\`version_siege\` text,
  	\`version_siret\` text,
  	\`version_registre\` text,
  	\`version_directeur\` text,
  	\`version_tva\` text,
  	\`version_mediateur\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`_pages_legales_v_created_at_idx\` ON \`_pages_legales_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_pages_legales_v_updated_at_idx\` ON \`_pages_legales_v\` (\`updated_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`demandes_essai\`;`)
  await db.run(sql`DROP TABLE \`messages\`;`)
  await db.run(sql`DROP TABLE \`cours\`;`)
  await db.run(sql`DROP TABLE \`_cours_v\`;`)
  await db.run(sql`DROP TABLE \`types_cours\`;`)
  await db.run(sql`DROP TABLE \`fermetures\`;`)
  await db.run(sql`DROP TABLE \`_fermetures_v\`;`)
  await db.run(sql`DROP TABLE \`formules_avantages\`;`)
  await db.run(sql`DROP TABLE \`formules\`;`)
  await db.run(sql`DROP TABLE \`_formules_v_version_avantages\`;`)
  await db.run(sql`DROP TABLE \`_formules_v\`;`)
  await db.run(sql`DROP TABLE \`avis\`;`)
  await db.run(sql`DROP TABLE \`_avis_v\`;`)
  await db.run(sql`DROP TABLE \`faq_pages\`;`)
  await db.run(sql`DROP TABLE \`faq\`;`)
  await db.run(sql`DROP TABLE \`_faq_v_version_pages\`;`)
  await db.run(sql`DROP TABLE \`_faq_v\`;`)
  await db.run(sql`DROP TABLE \`coachs\`;`)
  await db.run(sql`DROP TABLE \`coachs_texts\`;`)
  await db.run(sql`DROP TABLE \`_coachs_v\`;`)
  await db.run(sql`DROP TABLE \`_coachs_v_texts\`;`)
  await db.run(sql`DROP TABLE \`articles\`;`)
  await db.run(sql`DROP TABLE \`_articles_v\`;`)
  await db.run(sql`DROP TABLE \`categories\`;`)
  await db.run(sql`DROP TABLE \`medias\`;`)
  await db.run(sql`DROP TABLE \`videos\`;`)
  await db.run(sql`DROP TABLE \`utilisateurs_sessions\`;`)
  await db.run(sql`DROP TABLE \`utilisateurs\`;`)
  await db.run(sql`DROP TABLE \`mesures\`;`)
  await db.run(sql`DROP TABLE \`payload_kv\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_migrations\`;`)
  await db.run(sql`DROP TABLE \`creneaux_essai_plages_jours\`;`)
  await db.run(sql`DROP TABLE \`creneaux_essai_plages\`;`)
  await db.run(sql`DROP TABLE \`creneaux_essai\`;`)
  await db.run(sql`DROP TABLE \`creneaux_essai_texts\`;`)
  await db.run(sql`DROP TABLE \`_creneaux_essai_v_version_plages_jours\`;`)
  await db.run(sql`DROP TABLE \`_creneaux_essai_v_version_plages\`;`)
  await db.run(sql`DROP TABLE \`_creneaux_essai_v\`;`)
  await db.run(sql`DROP TABLE \`_creneaux_essai_v_texts\`;`)
  await db.run(sql`DROP TABLE \`bandeau_promo\`;`)
  await db.run(sql`DROP TABLE \`_bandeau_promo_v\`;`)
  await db.run(sql`DROP TABLE \`accueil_chiffres\`;`)
  await db.run(sql`DROP TABLE \`accueil_objectifs\`;`)
  await db.run(sql`DROP TABLE \`accueil_etapes\`;`)
  await db.run(sql`DROP TABLE \`accueil\`;`)
  await db.run(sql`DROP TABLE \`_accueil_v_version_chiffres\`;`)
  await db.run(sql`DROP TABLE \`_accueil_v_version_objectifs\`;`)
  await db.run(sql`DROP TABLE \`_accueil_v_version_etapes\`;`)
  await db.run(sql`DROP TABLE \`_accueil_v\`;`)
  await db.run(sql`DROP TABLE \`la_salle_zones\`;`)
  await db.run(sql`DROP TABLE \`la_salle\`;`)
  await db.run(sql`DROP TABLE \`la_salle_texts\`;`)
  await db.run(sql`DROP TABLE \`la_salle_rels\`;`)
  await db.run(sql`DROP TABLE \`_la_salle_v_version_zones\`;`)
  await db.run(sql`DROP TABLE \`_la_salle_v\`;`)
  await db.run(sql`DROP TABLE \`_la_salle_v_texts\`;`)
  await db.run(sql`DROP TABLE \`_la_salle_v_rels\`;`)
  await db.run(sql`DROP TABLE \`infos_club_horaires_jours\`;`)
  await db.run(sql`DROP TABLE \`infos_club_horaires\`;`)
  await db.run(sql`DROP TABLE \`infos_club\`;`)
  await db.run(sql`DROP TABLE \`_infos_club_v_version_horaires_jours\`;`)
  await db.run(sql`DROP TABLE \`_infos_club_v_version_horaires\`;`)
  await db.run(sql`DROP TABLE \`_infos_club_v\`;`)
  await db.run(sql`DROP TABLE \`seo\`;`)
  await db.run(sql`DROP TABLE \`_seo_v\`;`)
  await db.run(sql`DROP TABLE \`pages_legales\`;`)
  await db.run(sql`DROP TABLE \`_pages_legales_v\`;`)
}
