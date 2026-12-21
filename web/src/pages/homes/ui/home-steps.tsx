const STEPS = [
  {
    title: 'Ghi bút toán',
    description: 'Nhập thu (Nợ) và chi (Có) cho từng nguồn quỹ trong kỳ đang mở.',
  },
  {
    title: 'Đóng kỳ và đối soát',
    description: 'Khóa kỳ, rồi đối soát từng nguồn quỹ với sao kê. Cần mở lại thì mở lại kỳ.',
  },
  {
    title: 'Báo cáo',
    description: 'Mọi nguồn quỹ khớp là xong: hoàn tất đối soát và xem báo cáo kỳ.',
  },
];

export function HomeSteps() {
  return (
    <section className="bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 pt-12 md:px-6 md:pt-20">
        <h2 className="text-2xl font-bold tracking-tight md:text-4xl">
          Cách hoạt động: 3 bước mỗi kỳ
        </h2>
        <ol className="mt-8 grid gap-6 md:mt-10 md:grid-cols-3">
          {STEPS.map(({ title, description }, index) => (
            <li key={title} className="flex gap-4">
              <span className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-full font-semibold">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="text-muted-foreground mt-1 leading-relaxed">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
