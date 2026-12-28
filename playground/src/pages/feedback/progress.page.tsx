import { Progress, Ring, Skeleton, Spinner, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'progress',
  name: 'Progress, Skeleton, Spinner, Ring',
  group: 'feedback',
  text: 'Under 150 ms, nothing; then the shape of what comes; past 2 s, a figured progress. Bar 8, ring 32.\nOn a phone, the same.',
  states: [
    {
      id: 'skeleton',
      name: 'The shape of what comes',
      render: () => (
        <Surface padding="none" className="grid gap-3 p-4">
          {['w-[70%]', 'w-[46%]'].map((width) => (
            <div key={width} className="flex items-center gap-3">
              <Skeleton className="size-10" />
              <Skeleton className={`h-4 rounded-chip ${width}`} />
            </div>
          ))}
        </Surface>
      ),
    },
    {
      id: 'progress',
      name: 'How far',
      render: () => (
        <div className="grid gap-5">
          <div className="flex items-center gap-3">
            <Ring value={62} />
            <span>3 photos out of 5</span>
          </div>
          <Progress value={62} label="Upload" />
          <div className="flex items-center gap-3">
            <Spinner />
            <span>Connecting to home.example</span>
          </div>
        </div>
      ),
    },
    {
      id: 'ring',
      name: 'Rings',
      render: () => (
        <div className="flex items-center gap-5">
          <Ring value={63} size={28} label="19 seconds left" />
          <Ring value={12} size={28} urgent label="3 seconds left" />
          <Ring value={60} size={88} label="6 of 10 are strong" />
        </div>
      ),
    },
  ],
});
