import { ComponentProps } from 'react';
import { useForm } from 'react-hook-form';

import { Radio } from '@navikt/ds-react';

import { RhfForm } from '@navikt/fp-form-hooks';

import preview from '../../../.storybook/preview';
import { BlueRadioGroup } from './BlueRadioGroup';

type Props = Omit<ComponentProps<typeof BlueRadioGroup>, 'name' | 'control' | 'children'>;

const FormWithBlueRadioGroup = (args: Props) => {
    const formMethods = useForm();
    return (
        <RhfForm formMethods={formMethods}>
            <BlueRadioGroup name="test" {...args} control={formMethods.control}>
                <Radio value="1">test 1</Radio>
                <Radio value="2">test 2</Radio>
            </BlueRadioGroup>
        </RhfForm>
    );
};

const meta = preview.meta({
    title: 'components/BlueRadioGroup',
    component: FormWithBlueRadioGroup,
});

export const Default = meta.story({
    args: {
        label: 'Dette er en radioknapp som blir lysere når du trykker på den',
    },
});
