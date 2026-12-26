ALTER TABLE "nearby_place" ADD COLUMN "measured_on" date;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "sources" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "checks" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
-- Sources recorded so far, from the brochure and website readings. A person checks them before
-- publishing; web hosts that are neither a developer's nor GIFT City's are left out.
WITH brochure AS (
  SELECT project_id,
         (max(created_at) AT TIME ZONE 'Asia/Kolkata')::date AS day,
         bool_or(jsonb_array_length(coalesce(data->'units', '[]'::jsonb)) > 0) AS sized
  FROM source_record WHERE source = 'brochure' GROUP BY project_id
), link AS (
  SELECT s.project_id, u.url, s.created_at,
         CASE
           WHEN split_part(u.url, '/', 3) IN ('api.giftgujarat.in', 'giftgujarat.in') THEN 'giftcity'
           WHEN split_part(u.url, '/', 3) IN (
             'backend.shilpgroup.com', 'www.shilpgroup.com', 'prana.homes',
             'www.hiranandanicommunities.com', 'nilaspaces.com', 'flexonegiftcity.com',
             'sjsangath.com', 'regalia.co.in', 'www.regalia.co.in', 'www.janaadhar.com',
             'nakshatra-group.com', 'www.venusinfra.in', 'savvygroup.in', 'www.shivalikgroup.com',
             'www.atsgreens.com', 'www.bakeri.com', 'www.brigadegroup.com', 'licindia.in',
             'www.licindia.in') THEN 'developer'
         END AS kind
  FROM source_record s,
       jsonb_array_elements_text(
         CASE WHEN jsonb_typeof(s.data->'sources') = 'array' THEN s.data->'sources' ELSE '[]'::jsonb END
       ) AS u(url)
  WHERE s.source = 'website'
), web AS (
  SELECT project_id, kind, (max(created_at) AT TIME ZONE 'Asia/Kolkata')::date AS day,
         (array_agg(url ORDER BY (url LIKE '%.pdf'), url))[1] AS url
  FROM link WHERE kind IS NOT NULL GROUP BY project_id, kind
), entries AS (
  SELECT project_id, jsonb_build_object(
           'kind', 'brochure',
           'covers', CASE WHEN sized THEN '["details","sizes"]'::jsonb ELSE '["details"]'::jsonb END,
           'asOf', day::text, 'url', NULL) AS entry
  FROM brochure
  UNION ALL
  SELECT project_id, jsonb_build_object(
           'kind', kind, 'covers', '["details"]'::jsonb, 'asOf', day::text, 'url', url)
  FROM web
)
UPDATE project SET sources = found.list
FROM (SELECT project_id, jsonb_agg(entry) AS list FROM entries GROUP BY project_id) AS found
WHERE project.id = found.project_id;
