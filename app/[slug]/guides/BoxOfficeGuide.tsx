import { withOpenGraphUrl } from '@/lib/metadata';
import Link from 'next/link';
import type { Metadata } from 'next';
import { meta, brandPath } from '@/lib/data';
import { guidePath, GUIDES } from '@/lib/paths';
import { breadcrumbJsonLd, jsonLdScript, webPageJsonLd } from '@/lib/jsonld';
import { boxOfficeLastModified } from '@/lib/dates';
import type { BoxOffice } from '@/lib/types';
import BoxOfficeSection from '../BoxOfficeSection';
import FaqList from '../../FaqList';
import boxofficeData from '../../../public/boxoffice.json';

const boxoffice = boxofficeData as BoxOffice;
const PATH = guidePath(GUIDES.boxoffice);

export const boxOfficeMetadata: Metadata = withOpenGraphUrl({
  title: '박스오피스 순위 — 하루 관객 수 기준 1~10위',
  description:
    '영화진흥위원회(KOBIS) 집계 하루 관객 수 기준 박스오피스 1~10위. 누적 관객, 개봉일, 감독, 출연, 러닝타임, 관람등급.',
  alternates: { canonical: PATH },
});

function formatTargetDate(yyyymmdd: string): string {
  const y = yyyymmdd.slice(0, 4);
  const m = Number(yyyymmdd.slice(4, 6));
  const d = Number(yyyymmdd.slice(6, 8));
  return `${y}년 ${m}월 ${d}일`;
}

/**
 * 박스오피스 페이지. 순위 목록이 이 페이지의 본문이라 맨 위에 둔다.
 * 예전에는 목록 앞에 "1~3위 점유율 합계·10위 합산 관객·평균 러닝타임" 같은 계산 요약과
 * "읽는 법" 항목이 먼저 나와 순위를 찾으려면 한참 내려가야 했다. 계산 요약은 목록이
 * 이미 보여 주는 내용이라 뺐다.
 */
export default function BoxOfficePage() {
  const movies = boxoffice.movies;
  const top1 = movies[0];
  const targetDateLabel = formatTargetDate(boxoffice.targetDate);

  const crumbs = [
    { name: '홈', path: '/' },
    { name: '박스오피스', path: PATH },
  ];

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${targetDateLabel} 박스오피스 순위`,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: movies.length,
    itemListElement: movies.map((m) => ({
      '@type': 'ListItem',
      position: m.rank,
      item: {
        '@type': 'Movie',
        name: m.name,
        ...(m.openDate ? { dateCreated: m.openDate } : {}),
        ...(m.directors && m.directors.length > 0
          ? { director: m.directors.map((d) => ({ '@type': 'Person', name: d })) }
          : {}),
      },
    })),
  };

  const faqs = [
    ...(top1
      ? [
          {
            q: `${targetDateLabel} 박스오피스 1위는 무슨 영화인가요?`,
            a: `'${top1.name}'예요. 그날 ${top1.audienceToday.toLocaleString()}명, 개봉 뒤 누적 ${top1.audienceTotal.toLocaleString()}명이 봤어요(영화진흥위원회 통합전산망 집계).`,
          },
        ]
      : []),
    {
      q: '누적 관객이 더 많은 영화가 왜 아래에 있나요?',
      a: '순위는 누적이 아니라 그날 하루 관객 수로 정해요. 오래 상영한 영화는 누적은 많아도 그날 관객이 적으면 아래로 내려가요.',
    },
  ];

  return (
    <div className="wrap page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd(crumbs),
          webPageJsonLd(PATH, boxOfficeLastModified.toISOString()),
          itemListJsonLd,
        )}
      />
      <nav className="crumbs" aria-label="현재 위치">
        <ol>
          <li><Link href="/">홈</Link></li>
          <li>박스오피스</li>
        </ol>
      </nav>

      <h1>박스오피스 순위</h1>
      <p className="bo-page-meta">
        {targetDateLabel} 하루 관객 수 기준 · 영화진흥위원회 통합전산망 · 매주 월요일 갱신
      </p>

      <BoxOfficeSection data={boxoffice} />

      <section className="section" aria-labelledby="booking">
        <h2 id="booking">예매와 관람 등급</h2>
        <div className="prose">
          <p>
            큰 영화의 주말 상영시간표는 보통 2~4일 전부터 지점마다 차례로 열려요. 수요일 개봉작은
            월~화요일쯤이에요. IMAX·돌비 시네마·4DX 같은 특별관이 일반관보다 먼저 열리는 경우가 많고,
            일반관은 전날 오후에 회차가 더 붙기도 해요.
          </p>
          <p>
            12세·15세 관람가 영화는 나이가 안 돼도 보호자와 함께면 볼 수 있어요. 청소년관람불가는
            보호자가 있어도 만 19세 미만은 들어갈 수 없고, 입장할 때 신분증을 확인해요.
          </p>
          <p>
            상영시간표는 각 영화관 공식 사이트에 있어요.{' '}
            {meta.brands.map((b, i) => (
              <span key={b.key}>
                {i > 0 && ', '}
                <Link className="guide-inline-link" href={brandPath(b.segment)}>{b.name}</Link>
              </span>
            ))}{' '}
            지점 목록에서 갈 지점을 고르면 공식 시간표로 연결돼요.
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="bo-faq">
        <h2 id="bo-faq">자주 묻는 질문</h2>
        <FaqList style={{ marginTop: 18 }} items={faqs} />
      </section>
    </div>
  );
}
