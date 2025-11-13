"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ---------------------------------------------
// 맞춤 대체식품 추천 테스트 (Pastel Blue + Cute Font + Emoji)
// - Tailwind + shadcn/ui
// - 파스텔 블루 톤, Jua 폰트, 결과에 이모지 배지 추가
// ---------------------------------------------

// 결과 이모지 매핑
const EMOJI: Record<string, string> = {
  vitaminC: "🍓",
  probiotics: "🥛",
  omega3: "🐟",
  ginseng: "🫚",
  lutein: "🫐🥬",
  antioxidants: "🍅🍵",
  hydration: "🥥💦",
  protein: "🍖",
  fiber: "🍎",
};

// 카테고리 정의 (건강기능식품 기능별)
const CATS = {
  vitaminC: { label: "비타민 C", desc: "면역·피로", foods: [
    { name: "딸기", why: "비타민 C 풍부, 항산화" },
    { name: "오렌지/자몽", why: "감귤류의 비타민 C" },
    { name: "브로콜리", why: "열 안정성 비교적 우수" },
  ] },
  probiotics: { label: "유산균", desc: "장 건강", foods: [
    { name: "요거트/그릭요거트", why: "프로바이오틱스 공급" },
    { name: "케피어", why: "발효유, 유산균 다변성" },
    { name: "김치·된장", why: "발효 식품의 미생물" },
  ] },
  omega3: { label: "오메가3", desc: "집중·혈중지질", foods: [
    { name: "연어·고등어", why: "EPA/DHA 공급" },
    { name: "호두", why: "ALA 공급" },
    { name: "아마씨/치아씨드", why: "식물성 오메가3" },
  ] },
  ginseng: { label: "홍삼(활력)", desc: "피로·활력", foods: [
    { name: "인삼차/생강레몬차", why: "체력 보강·컨디션" },
    { name: "대추차", why: "피로 회복 보조" },
    { name: "꿀유자차", why: "환절기 컨디션" },
  ] },
  lutein: { label: "루테인", desc: "눈 건강", foods: [
    { name: "시금치", why: "루테인·지아잔틴" },
    { name: "블루베리", why: "안토시아닌" },
    { name: "케일", why: "카로티노이드" },
  ] },
  protein: { label: "단백질", desc: "운동·회복", foods: [
    { name: "닭가슴살", why: "고단백·저지방" },
    { name: "두부/두유", why: "식물성 단백질" },
    { name: "그릭요거트", why: "단백질+칼슘" },
  ] },
  hydration: { label: "수분/전해질", desc: "수분보충", foods: [
    { name: "코코넛워터", why: "칼륨 등 전해질" },
    { name: "수분 많은 과일(수박, 배)", why: "수분 보충" },
    { name: "허브워터", why: "기호성↑ 섭취량↑" },
  ] },
  antioxidants: { label: "항산화", desc: "피부·노화", foods: [
    { name: "토마토", why: "라이코펜" },
    { name: "다크초콜릿(≥70%)", why: "카카오 폴리페놀" },
    { name: "녹차", why: "카테킨" },
  ] },
  fiber: { label: "식이섬유", desc: "배변·포만감", foods: [
    { name: "귀리", why: "β-글루칸" },
    { name: "바나나", why: "프리바이오틱스" },
    { name: "사과", why: "펙틴" },
  ] },
} as const;

// 질문 데이터
const QUESTIONS = [
  { id: "wake", title: "아침에 일어나면 드는 생각은?", options: [
      { label: "아 너무 피곤해... 졸려", score: { vitaminC: 1, ginseng: 1 } },
      { label: "아 쾌변하고 싶다", score: { probiotics: 2, fiber: 1 } },
  ]},
  { id: "noon", title: "점심 먹고 나면 어떤가요?", options: [
      { label: "더부룩하고 졸려요", score: { probiotics: 2, fiber: 1 } },
      { label: "바로 에너지 업!", score: { vitaminC: 1, antioxidants: 1 } },
  ]},
  { id: "work", title: "퇴근 후 당신의 모습은?", options: [
      { label: "소파와 한 몸", score: { ginseng: 2, vitaminC: 1 } },
      { label: "운동으로 마무리", score: { protein: 2, omega3: 1 } },
  ]},
  { id: "eyes", title: "하루 종일 가장 많이 하는 일은?", options: [
      { label: "컴퓨터/스마트폰 보기", score: { lutein: 2, antioxidants: 1 } },
      { label: "야외 활동", score: { vitaminC: 1, omega3: 1 } },
  ]},
  { id: "drink", title: "하루 물 섭취는?", options: [
      { label: "적게 마셔요", score: { hydration: 2 } },
      { label: "1~2L 챙겨요", score: { antioxidants: 1 } },
  ]},
  { id: "skin", title: "피부 상태 한마디?", options: [
      { label: "푸석/트러블", score: { antioxidants: 2, vitaminC: 1 } },
      { label: "건조/당김", score: { omega3: 2 } },
  ]},
];

// 유틸: 점수 합산
const emptyScore = Object.keys(CATS).reduce((acc, k) => ({ ...acc, [k]: 0 }), {} as Record<keyof typeof CATS, number>);

function addScore(base: Record<string, number>, delta: any): Record<string, number> {
  const out: Record<string, number> = { ...base };
  Object.entries(delta).forEach(([k, v]) => {
    if (v !== undefined) { 
      out[k] = (out[k] || 0) + (v as number);
    }
  });
  return out;
}

export default function ReplacementFoodQuiz() {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(QUESTIONS.length).fill(-1));
  const [scores, setScores] = useState<Record<string, number>>(emptyScore);
  const total = QUESTIONS.length;
  const progress = Math.round(((idx) / total) * 100);

  // cute font 주입 (Jua)
  useEffect(() => {
    const id = "font-jua-link";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Jua&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const handleSelect = (optionIdx: number) => {
    const nextAnswers = [...answers];
    nextAnswers[idx] = optionIdx;

    // 전체 재계산
    let nextScores: Record<string, number> = { ...emptyScore };
    QUESTIONS.forEach((qq, i) => {
      const ans = nextAnswers[i];
      if (ans >= 0) {
        nextScores = addScore(nextScores, qq.options[ans].score);
      }
    });

    setAnswers(nextAnswers);
    setScores(nextScores);
  };

  const canNext = answers[idx] >= 0;
  const isLast = idx === total - 1;

  const topCats = useMemo(() => {
    const arr = Object.entries(scores) as [keyof typeof CATS, number][];
    arr.sort((a, b) => b[1] - a[1]);
    return arr.slice(0, 3);
  }, [scores]);

  const resetAll = () => {
    setIdx(0);
    setAnswers(Array(QUESTIONS.length).fill(-1));
    setScores(emptyScore);
  };

  const goNext = () => {
    if (!canNext) return;
    if (isLast) return; // 결과 화면으로
    setIdx((i) => i + 1);
  };
  const goPrev = () => setIdx((i) => Math.max(0, i - 1));

  const finished = isLast && answers[idx] >= 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white px-4 py-8" style={{ fontFamily: `'Jua', ui-sans-serif, system-ui, -apple-system` }}>
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-sky-900">맞춤 대체식품 추천 테스트</h1>
          <Badge className="rounded-2xl text-sm bg-sky-100 text-sky-800 border border-sky-200">Beta</Badge>
        </header>

        {!finished && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <Card className="rounded-2xl shadow-sm border-sky-200">
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <CardTitle className="text-lg md:text-xl text-sky-900">
                    Q{idx + 1}. {QUESTIONS[idx].title}
                  </CardTitle>
                  <div className="w-36">
                    <Progress value={progress} className="[&>div]:bg-sky-600 bg-sky-100" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3">
                  {QUESTIONS[idx].options.map((opt, i) => (
                    <button
                      key={i}
                      className={[
                        "w-full text-left border rounded-2xl p-4 transition",
                        answers[idx] === i
                          ? "border-sky-700 bg-sky-700 text-white shadow"
                          : "border-sky-200 hover:bg-sky-50",
                      ].join(" ")}
                      onClick={() => handleSelect(i)}
                    >
                      <div className="font-medium">{opt.label}</div>
                      <div className="mt-1 text-xs text-sky-700/70">선택하면 바로 저장돼요</div>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <Button variant="outline" onClick={goPrev} disabled={idx === 0} className="border-sky-200 text-sky-800 hover:bg-sky-50">이전</Button>
                  {isLast ? (
                    <Button onClick={() => { /* no-op, finished는 상단 조건으로 제어 */ }} disabled={!canNext} className="bg-sky-600 hover:bg-sky-700">
                      결과 보기
                    </Button>
                  ) : (
                    <Button onClick={goNext} disabled={!canNext} className="bg-sky-600 hover:bg-sky-700">다음</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <AnimatePresence>
          {finished && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <Card className="rounded-2xl shadow-sm border-sky-200">
                <CardHeader>
                  <CardTitle className="text-xl md:text-2xl flex items-center gap-2 text-sky-900">
                    <CheckCircle2 className="h-6 w-6 text-sky-700" />
                    당신에게 맞는 대체식품 추천
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="text-sm text-sky-900/70">답변을 기반으로 상위 카테고리 3가지를 추려서 식품을 제안해요. (건강기능식품 ➜ 대체 식품)</div>

                  <div className="grid gap-4 md:grid-cols-3">
                    {topCats.map(([k]) => {
                      const cat = (CATS as any)[k];
                      const emoji = EMOJI[k as keyof typeof EMOJI] ?? "✨";
                      return (
                        <div key={String(k)} className="border rounded-2xl p-4 border-sky-200 bg-white/60">
                          <div className="flex items-center gap-2">
                            <span className="text-xl leading-none">{emoji}</span>
                            <div className="text-xs text-sky-800/70">우선순위</div>
                          </div>
                          <div className="mt-1 font-semibold text-sky-900">{cat.label} · {cat.desc}</div>
                          <div className="mt-3 space-y-2">
                            {cat.foods.map((f: any, i: number) => (
                              <div key={i} className="text-sm text-sky-900">
                                <span className="font-medium">• {f.name}</span>
                                <span className="text-sky-900/70"> — {f.why}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-sky-50 p-4 text-sm leading-6 border border-sky-200">
                    <p className="font-medium text-sky-900">활용 팁</p>
                    <ul className="list-disc pl-5 mt-1 text-sky-900/80">
                      <li>같은 카테고리 내 식품을 주 3~4회 교차 섭취하면 편해요.</li>
                      <li>유당 민감하면 요거트 대신 발효 두유, 케피어를 시도해 보세요.</li>
                      <li>오메가3는 주 2회 등푸른생선 또는 호두/아마씨로 보충해요.</li>
                    </ul>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs text-sky-800/70">* 본 테스트는 일반 정보 제공이며, 치료/진단 목적이 아닙니다.</div>
                    <Button variant="outline" onClick={resetAll} className="gap-2 border-sky-200 text-sky-800 hover:bg-sky-50"><RotateCcw className="h-4 w-4"/>다시 하기</Button>
                  </div>

                  {/* 이미지를 맨 아래에 전체 너비로 표시 */}
                  <div className="w-full">
                    <img 
                      src="/image.png" 
                      alt="결과 이미지" 
                      className="w-full h-auto object-contain rounded-2xl"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 선택한 항목 미리보기 (선택적) */}
        <div className="mx-auto mt-6 max-w-3xl text-center text-xs text-sky-800/60">
          {answers.some((a) => a >= 0) && (
            <div>
              진행률 {Math.round(((answers.filter(a=>a>=0).length)/total)*100)}%
            </div>
          )}
        </div>
      </div>
    </div>
  );
}