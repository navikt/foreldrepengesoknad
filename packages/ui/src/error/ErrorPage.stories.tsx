import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { ErrorPage } from './ErrorPage';

const meta = preview.meta({
    title: 'ErrorPage',
    component: ErrorPage,
});

export const Default = meta.story({
    args: {
        appName: 'engangsstonad',
        errorMessage: 'Kall mot url: ‘/hjelpemidler/barnebriller/api/vilkarsgrunnlag’ feilet,  At S.kallFeilet',
        retryCallback: action('button-click'),
    },
});
