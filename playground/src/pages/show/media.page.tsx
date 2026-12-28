import { AppIcon, KindIcon, Media, RowThumbnail, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

export default defineEntry({
  id: 'media',
  name: 'Media, KindIcon, AppIcon, RowThumbnail',
  group: 'show',
  text: 'Pills on a pastel, without letters; 40 with radius 12 in a row, 24 with radius 8 under a document. In lists too, a thing is known by its head: a photo is its picture, a video bears a triangle, a document the top of its page at a third.\nOn a phone, the same.',
  states: [
    {
      id: 'kinds',
      name: 'Kinds, apps and thumbnails',
      render: () => (
        <Surface className="mx-auto grid w-[min(440px,100%)] gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <KindIcon kind="document" label="Document" />
            <KindIcon kind="pdf" label="PDF" />
            <KindIcon kind="spreadsheet" label="Spreadsheet" />
            <KindIcon kind="archive" label="Archive" />
            <KindIcon kind="audio" size={24} label="Sound" />
            <AppIcon app="drive" label="Drive" />
            <AppIcon app="mail" size={40} label="Mail" />
            <Media icon="folder-simple" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <RowThumbnail kind="image" src={SAMPLES.dune} />
            <RowThumbnail kind="video" src={SAMPLES.sea} />
            <RowThumbnail
              kind="spreadsheet"
              page={
                <>
                  <b>Budget</b>
                  <p>Food 240</p>
                  <p>Travel 120</p>
                </>
              }
            />
            <RowThumbnail kind="archive" />
          </div>
        </Surface>
      ),
    },
  ],
});
