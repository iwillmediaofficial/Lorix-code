import { requireStaff, staffJson } from '@/lib/auth';
import { PageTitle, Empty } from '@/components/admin/ui';
import { AddSocialForm, SocialRow, type EditableSocial } from '@/components/admin/SocialForm';
import { isPlatform, platformKeys } from '@/lib/social-platforms';

export const metadata = { title: 'Social links' };

export default async function SocialPage() {
  const staff = await requireStaff();
  const rows = await staffJson<EditableSocial[]>('social_links?select=id,platform,url,active,sort_order&order=sort_order.asc,created_at.asc').catch(() => null);
  const list = (rows ?? []).filter((r) => isPlatform(r.platform));
  const live = list.filter((r) => r.active && r.url).length;
  const unused = platformKeys.filter((p) => !list.some((r) => r.platform === p));
  return (
    <>
      <PageTitle
        title="Social links"
        sub={`${live} shown in the website footer and on the Contact page. A platform with no link stays hidden.`}
      >
        <a href="/contact" target="_blank" className="btn btn-outline">View on site ↗</a>
      </PageTitle>
      {rows === null ? (
        <Empty>Could not load the social links. Refresh the page to try again.</Empty>
      ) : (
        <div className="space-y-6">
          {list.length === 0 ? (
            <Empty>No social links yet. Add one below. Until then the site shows the original links.</Empty>
          ) : (
            <ul className="card divide-y divide-line">
              {list.map((s, i) => (
                <SocialRow key={s.id} link={s} first={i === 0} last={i === list.length - 1} isAdmin={staff.role === 'admin'} />
              ))}
            </ul>
          )}
          {unused.length > 0 && <AddSocialForm platforms={unused} />}
          <p className="text-sm text-slate-500">
            Links also go into the site&apos;s search engine data (except WhatsApp), which helps Google connect these profiles to LORIX Energy.
            The floating WhatsApp button keeps using your phone number, so it can say which page the visitor is on.
          </p>
        </div>
      )}
    </>
  );
}
