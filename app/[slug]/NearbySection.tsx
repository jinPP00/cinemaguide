import Link from 'next/link';
import { branchPath } from '@/lib/data';
import { nearbyBranches, formatDistance } from '@/lib/geo';
import type { Branch } from '@/lib/types';

export default function NearbySection({ branch }: { branch: Branch }) {
  const nearby = nearbyBranches(branch);
  if (nearby.length === 0) return null;

  const nearest = nearby[0].km;
  const isIsolated = nearest > 3;

  return (
    <section className="section" aria-labelledby="nearby-cinemas">
      <h2 id="nearby-cinemas">{branch.name} {branch.brandName} 근처 다른 영화관</h2>
      <p className="section-kicker">
        {isIsolated
          ? `3km 안에는 다른 영화관이 없어요. 가장 가까운 곳은 ${formatDistance(nearest)} 떨어져 있어요.`
          : '가까운 순서예요. 거리는 직선거리예요.'}
      </p>

      <div className="data-table-shell">
        <table className="data-table data-table--nearby data-table--stack">
          <thead>
            <tr>
              <th scope="col">영화관</th>
              <th scope="col">거리</th>
              <th scope="col">주소</th>
              <th scope="col">특별관</th>
            </tr>
          </thead>
          <tbody>
            {nearby.map(({ branch: other, km }) => (
              <tr key={other.id}>
                <th scope="row"><Link className="guide-inline-link" href={branchPath(other)}>{other.name} {other.brandName}</Link></th>
                <td data-label="거리">{formatDistance(km)}</td>
                <td data-label="주소">{other.address}</td>
                <td data-label="특별관" className="muted">{other.specialScreens.length > 0 ? other.specialScreens.join(', ') : '일반관'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
