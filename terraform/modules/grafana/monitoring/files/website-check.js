// Opens the home page in a browser and checks its title, heading and login button.
// Terraform fills in the url.
import { check, fail } from 'k6';
import { browser } from 'k6/browser';

export const options = {
  scenarios: {
    default: {
      executor: 'shared-iterations',
      options: { browser: { type: 'chromium' } },
    },
  },
};

export default async function () {
  const page = await browser.newPage();
  let title = '';
  let heading = '';
  let hasButton = false;
  let passed = false;

  try {
    await page.goto('${url}');
    title = await page.title();

    const h1 = page.getByRole('heading', { level: 1 });
    await h1.waitFor();
    heading = (await h1.textContent()).normalize('NFC');

    const button = page.getByRole('button', { name: 'Đăng nhập', exact: true }).first();
    await button.waitFor({ state: 'visible' });
    hasButton = true;
  } catch (e) {
    console.error(e.message);
  } finally {
    passed = check(null, {
      'title is correct': () => title === 'Sumni-Finance',
      'heading is correct': () =>
        ['Ghi sổ theo kỳ.', 'Đối soát từng nguồn quỹ.', 'Báo cáo chính xác.'].every((line) =>
          heading.includes(line.normalize('NFC')),
        ),
      'login button is visible': () => hasButton,
    });
    await page.close();
  }

  // The alert reads probe_success, so a failed check must fail the whole run.
  if (!passed) fail('the home page is not as expected');
}
