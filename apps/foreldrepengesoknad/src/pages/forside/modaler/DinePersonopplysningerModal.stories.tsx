import preview from '../../../../.storybook/preview';
import { DinePersonopplysningerModal } from './DinePersonopplysningerModal';

const meta = preview.meta({
    title: 'pages/forside/DinePersonopplysningerModal',
    component: DinePersonopplysningerModal,
});

export const Default = meta.story({
    args: {
        isOpen: true,
        onRequestClose: () => alert('Du prøver å lukke'),
    },
});
