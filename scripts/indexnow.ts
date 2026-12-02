/*
  Tells IndexNow (Bing, Yandex, Seznam, Naver and others that share the feed)
  that the site's pages changed, so they recrawl now rather than on their own
  schedule. Google does not take part.

  The key is public by design: public/<key>.txt proves this host sent the
  request. The script checks that file is live first, because a submission
  made before the key deploys is rejected and can get the key ignored.

  Usage: bun run indexnow            submit
         bun run indexnow --dry-run  print the request, send nothing
*/
import { SITE_HOST, SITE_ORIGIN, siteUrls } from "./site-urls";

export const INDEXNOW_KEY = "8abad17a463d20aed245d0c5154bb32d";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const keyLocation = `${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`;

const body = {
  host: SITE_HOST,
  key: INDEXNOW_KEY,
  keyLocation,
  urlList: siteUrls(),
};

if (process.argv.includes("--dry-run")) {
  console.log(`POST ${ENDPOINT}\n${JSON.stringify(body, null, 2)}`);
  process.exit(0);
}

const keyFile = await fetch(keyLocation, { redirect: "manual" });
const served = keyFile.ok ? (await keyFile.text()).trim() : "";
if (served !== INDEXNOW_KEY) {
  console.error(
    `indexnow: ${keyLocation} is not live yet (status ${keyFile.status}). Deploy first, then run this again.`,
  );
  process.exit(1);
}

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(body),
});

/* 200: accepted. 202: accepted, key check still pending. */
if (res.status === 200 || res.status === 202) {
  console.log(
    `indexnow: submitted ${body.urlList.length} URLs (status ${res.status})\n${body.urlList.join("\n")}`,
  );
} else {
  console.error(
    `indexnow: rejected with status ${res.status} ${res.statusText}\n${await res.text()}`,
  );
  process.exit(1);
}
