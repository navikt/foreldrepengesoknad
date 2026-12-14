import { setupStorybookTests } from '@navikt/fp-utils-test/vitest';

import '../.storybook/preview';

setupStorybookTests({ scrollTo: true, streams: true });
