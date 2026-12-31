import React, { useMemo, useState } from 'react';
import TrackerListCard from '@/components/TrackerListCard';
import MonthlySummaryCard from '@/components/MonthlySummaryCard';
import DateSelectorCard from '@/components/DateSelectorCard';
import BasePage from '@/components/BasePage';
import Wrapped2026 from '@/components/Wrapped2026';

const HistoryPage: React.FC = () => {
  const [date, setDate] = useState<Date>(new Date());
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const month = useMemo(() => new Date(year, monthIndex, 1), [year, monthIndex]);

  return (
    <BasePage showBackButton={true} pageTitle="History">
      <main className="w-full max-w-md z-10 flex-1 flex flex-col gap-4">
        <Wrapped2026 />
        <DateSelectorCard date={date} onDateChange={setDate} />
        <TrackerListCard date={date} showViewMore={false} onDateChange={setDate} title="Daily Log" />
        <MonthlySummaryCard date={month} />
      </main>
    </BasePage>
  );
};

export default HistoryPage;
