'use client';

import { useState } from 'react';
import type { BoxOffice, BoxOfficeMovie } from '@/lib/types';

/**
 * 박스오피스 순위. 데이터는 서버(빌드 시점)에서 넘겨받아 정적 HTML에 그대로
 * 구워진다 — 접기/펼치기 상호작용 때문에만 클라이언트 컴포넌트다.
 *
 * 예전에는 브라우저에서 /boxoffice.json을 fetch 했다. "JSON 하나만 갈아끼우면
 * 425개 페이지를 다시 굽지 않아도 된다"는 이유였는데, 실제 운영에서는 갱신
 * 워크플로(.github/workflows/boxoffice.yml)가 이 JSON을 저장소에 커밋·푸시하고
 * 그 푸시로 Cloudflare가 어차피 전체를 다시 빌드한다. 재빌드를 피한다는 이점이
 * 이미 사라진 상태였고, 대신 아래 손해만 남아 있었다:
 *   - GPTBot·ClaudeBot 같은 LLM 크롤러는 자바스크립트를 실행하지 않아서 이
 *     섹션이 통째로 빈 채로 수집된다(AI 검색 대응에 치명적)
 *   - 검색엔진도 렌더링 큐를 거쳐야 내용을 본다
 *   - 로딩 스켈레톤 → 실제 목록 교체 과정에서 레이아웃이 밀린다(CLS)
 * 그래서 서버 렌더링으로 되돌렸다.
 *
 * ⚠️ "이러면 425페이지가 매주 한꺼번에 바뀌어서 SEO에 불리하지 않냐"는 질문이
 * 재차 나왔던 부분(2026-08-09) — 결론: 문제 없음, 유지하기로 확정함.
 *   - 뉴스 사이트 "실시간 인기기사", 쇼핑몰 "지금 뜨는 상품"과 똑같은 패턴.
 *     같은 위젯이 수많은 페이지에서 동시에 갱신되는 건 흔하고 정상이다.
 *     Google은 "페이지 간 겹침"이 아니라 "이 페이지의 핵심 콘텐츠가 뭔가"를
 *     본다 — 지점 페이지 핵심(주소·교통·주차·요금)은 지점마다 다 다르다.
 *   - 이 섹션은 페이지 전체 텍스트의 약 11%뿐이다(측정 확인, 2026-08-09
 *     서울강남-cgv 기준). 위험 수위(50%+)에 한참 못 미친다.
 *   - 진짜 위험한 건 "거짓 신선도 신호"였는데, 그건 이미 별도로 막혀 있다 —
 *     dateModified·sitemap lastmod는 lib/dates.ts에서 박스오피스를 아예
 *     참고하지 않고 checkedAt만 쓴다(주석 참고). 즉 "콘텐츠는 실제로 바뀌지만
 *     메타데이터로 거짓 광고는 안 하는" 상태라 안전하다.
 *   같은 걱정으로 다시 JS fetch로 되돌리지 말 것 — 위 세 가지 근거로 이미 검토·
 *   기각됐다.
 */
export default function BoxOfficeSection({ data }: { data: BoxOffice | null }) {
  const [openCd, setOpenCd] = useState<string | null>(null);

  if (!data || data.movies.length === 0) return null;
  const topToday = Math.max(...data.movies.map((m) => m.audienceToday), 1);

  return (
    <section className="section" aria-labelledby="boxoffice">
      <h2 id="boxoffice">{formatTargetDate(data.targetDate)} 1~{data.movies.length}위</h2>
      <ol className="boxoffice-list">
        {data.movies.map((m) => {
          const isOpen = openCd === m.movieCd;
          const days = daysSinceOpen(m.openDate, data.targetDate);
          return (
            <li className="bo-item-wrap" key={m.movieCd}>
              <button
                type="button"
                className="bo-item"
                aria-expanded={isOpen}
                onClick={() => setOpenCd(isOpen ? null : m.movieCd)}
              >
                <span className={`bo-rank${m.rank === 1 ? ' bo-rank--top' : ''}`}>{m.rank}</span>
                {m.posterUrl ? (
                  // 영화 포스터는 장식이 아니라 내용을 담은 이미지다. alt를 비우면
                  // 스크린리더·이미지 검색 양쪽에서 무엇인지 알 수 없다.
                  // width/height를 박아둬야 이미지 로드 전후로 줄이 밀리지 않는다(CLS).
                  <img
                    className="bo-poster"
                    src={toHttps(m.posterUrl)}
                    alt={`${m.name} 포스터`}
                    width={40}
                    height={56}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="bo-poster bo-poster-empty" aria-hidden="true" />
                )}
                <span className="bo-main">
                  <span className="bo-name">{m.name}</span>
                  <span className="bo-meta">
                    {days != null && <>개봉 {days}일째 · </>}누적 {formatAudience(m.audienceTotal)}
                  </span>
                  {/* 그날 관객 수를 1위와 견준 막대. 1위만 주황, 나머지는 회색 */}
                  <span className="bo-bar" aria-hidden="true">
                    <span style={{ width: `${Math.max(2, (m.audienceToday / topToday) * 100)}%` }} />
                  </span>
                </span>
                <span className="bo-today">
                  <span className="num">{m.audienceToday.toLocaleString()}</span>
                  <span className="bo-today-label">명</span>
                </span>
                <svg
                  className={`bo-chevron${isOpen ? ' is-open' : ''}`}
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              {/* 상세는 조건부 렌더링이 아니라 hidden 속성으로 접는다. 조건부로
                  두면 감독·개봉일·관객 수가 정적 HTML에 아예 없어서 검색엔진과
                  자바스크립트를 안 돌리는 수집기에는 이름과 순위만 보였다. */}
              <div hidden={!isOpen}>
                <MovieDetail movie={m} />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="bo-credit">
        오른쪽 숫자는 그날 관객 수예요. 순위·관객 수는 영화진흥위원회(KOBIS), 감독·출연·포스터는
        한국영상자료원(KMDb) 자료예요.
      </p>
    </section>
  );
}

function formatTargetDate(yyyymmdd: string): string {
  return `${Number(yyyymmdd.slice(4, 6))}월 ${Number(yyyymmdd.slice(6, 8))}일`;
}

/** 집계일 기준 개봉 며칠째인지. 개봉일이 없거나 집계일보다 뒤면 null */
function daysSinceOpen(openIso: string, targetYmd: string): number | null {
  const open = Date.parse(openIso);
  const target = Date.parse(`${targetYmd.slice(0, 4)}-${targetYmd.slice(4, 6)}-${targetYmd.slice(6, 8)}`);
  if (Number.isNaN(open) || Number.isNaN(target) || target < open) return null;
  return Math.round((target - open) / 86_400_000) + 1;
}

/** 누적 관객은 만 명 단위로 읽는다: 802,931 → 80.3만 명, 3,169,487 → 317만 명 */
function formatAudience(n: number): string {
  if (n < 10_000) return `${n.toLocaleString()}명`;
  const man = n / 10_000;
  return `${man >= 100 ? Math.round(man).toLocaleString() : man.toFixed(1)}만 명`;
}

function formatOpenDate(iso: string): string | null {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return `${match[1]}년 ${Number(match[2])}월 ${Number(match[3])}일`;
}

function MovieDetail({ movie: m }: { movie: BoxOfficeMovie }) {
  const rows: { label: string; value: string }[] = [];
  // 개봉일·매출 점유율은 KOBIS가 순위와 함께 내려주는 값인데 받아만 두고
  // 화면에 내보내지 않고 있었다. 순위(집계일 관객 수)와 누적 관객 수가 왜
  // 어긋나는지는 개봉일을 같이 봐야 읽힌다.
  const opened = formatOpenDate(m.openDate);
  if (opened) rows.push({ label: '개봉일', value: opened });
  rows.push({ label: '누적 관객', value: `${m.audienceTotal.toLocaleString()}명` });
  if (m.salesShare > 0) rows.push({ label: '매출 점유율', value: `${m.salesShare}%` });
  if (m.directors?.length) rows.push({ label: '감독', value: m.directors.join(', ') });
  if (m.actors?.length) rows.push({ label: '출연', value: m.actors.join(', ') });
  if (m.genres?.length) rows.push({ label: '장르', value: m.genres.join(', ') });
  if (m.watchGrade) rows.push({ label: '관람등급', value: m.watchGrade });
  if (m.runtime) rows.push({ label: '러닝타임', value: `${m.runtime}분` });
  if (m.nations?.length) rows.push({ label: '제작국가', value: m.nations.join(', ') });

  if (rows.length === 0 && !m.posterUrl) {
    return <div className="bo-detail bo-detail-empty">상세 정보가 없어요</div>;
  }

  return (
    <div className="bo-detail">
      {m.posterUrl && (
        <img
          className="bo-poster-lg"
          src={toHttps(m.posterUrl)}
          alt={`${m.name} 포스터`}
          loading="lazy"
          decoding="async"
        />
      )}
      {rows.length > 0 ? (
        <dl className="bo-detail-rows">
          {rows.map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="bo-detail-empty" style={{ padding: 0 }}>상세 정보가 없어요</p>
      )}
    </div>
  );
}

/**
 * KMDb가 내려주는 포스터 주소는 http:// 로 시작한다. https 페이지에서 그대로
 * 쓰면 혼합 콘텐츠(mixed content)라 브라우저 콘솔에 지점 페이지마다 10건씩
 * 경고가 뜬다. 크롬은 https로 자동 승격해 지금은 보이긴 하지만 정상 상태는
 * 아니고, 승격을 지원하지 않는 환경에서는 이미지가 아예 차단된다.
 * 같은 호스트가 https도 제공하는 것을 확인했으므로 올려서 쓴다.
 */
function toHttps(url: string): string {
  return url.replace(/^http:\/\//, 'https://');
}
