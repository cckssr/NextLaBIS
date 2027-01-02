"use client";

import { Alert, Button, Group, Modal, Stack, TextInput } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useState } from "react";

import { CopyTextButton } from "@/components/shared/CopyTextButton/CopyTextButton.client";
import { SELECT_ALL_PROPS } from "@/components/shared/selectAllProps";
import {
  toDay,
  toEndOfDay,
  type NewAccessToken,
  type TokenCreationResult,
} from "@/lib/accessTokens/accessToken";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatCount } from "@/lib/utils/pluralize";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

const DAY = 86_400_000;

/** openBIS has no limit, but the name has to fit into a list. */
const MAX_NAME = 100;

interface NewTokenFormProps {
  /** How long a token can be valid at most, in ms. */
  maxValidity: number;
  onCreate: (token: NewAccessToken) => Promise<TokenCreationResult>;
  onClose: () => void;
}

export interface NewTokenDialogProps extends NewTokenFormProps {
  opened: boolean;
}

/** The days a token can end on, as `YYYY-MM-DD`. */
function getDayLimits(maxValidity: number) {
  const now = new Date();
  return {
    first: toDay(now),
    last: toDay(new Date(now.getTime() + maxValidity)),
  };
}

interface CreatedToken {
  secret: string;
  validTo?: string;
}

/** The only time the token is shown. */
function CreatedTokenView({
  secret,
  validTo,
  onClose,
}: CreatedToken & { onClose: () => void }) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  return (
    <Stack>
      {/* Why to copy it now. */}
      <Alert
        color="warning"
        icon={<IconAlertTriangle aria-hidden />}
        title="Copy the token now"
      >
        NextLaBIS does not show it again. Keep it like a password: it has all
        your rights.
      </Alert>
      <TextInput
        label="Token"
        description={
          validTo &&
          `Valid until ${formatInstantForDisplay(new Date(validTo), locale, timeZone)}`
        }
        readOnly
        data-autofocus
        value={secret}
        rightSection={<CopyTextButton value={secret} label="Copy token" />}
        {...SELECT_ALL_PROPS}
      />
      <Group justify="flex-end">
        <Button onClick={onClose}>Done</Button>
      </Group>
    </Stack>
  );
}

function NewTokenForm({ maxValidity, onCreate, onClose }: NewTokenFormProps) {
  const [limits] = useState(() => getDayLimits(maxValidity));
  const [created, setCreated] = useState<CreatedToken>();
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: { name: "", lastDay: limits.last },
    check: ({ name }) => (name.trim() ? {} : { name: "Required" }),
    onSubmit: async ({ name, lastDay }) => {
      const result = await onCreate({
        name: name.trim(),
        validTo: toEndOfDay(lastDay),
      });
      if (!result.ok) return result;
      setCreated(result);
      return { ok: true, code: name };
    },
    // The view of the new token takes the place of the form.
    onDone: () => undefined,
  });

  if (created) return <CreatedTokenView {...created} onClose={onClose} />;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <Stack>
        {/* What the token is for. */}
        <TextInput
          label="Name"
          description="The program or computer that uses it, e.g. Nightly export"
          withAsterisk
          aria-required
          data-autofocus
          autoComplete="off"
          maxLength={MAX_NAME}
          {...field("name")}
          value={values.name}
          onChange={(event) => set({ name: event.currentTarget.value })}
        />
        {/* How long it works. */}
        <DatePickerInput
          label="Last day"
          description={`At most ${formatCount(Math.max(1, Math.round(maxValidity / DAY)), "day")} on this server`}
          valueFormat="YYYY-MM-DD"
          minDate={limits.first}
          maxDate={limits.last}
          {...field("lastDay")}
          value={values.lastDay}
          onChange={(day) => day && set({ lastDay: day })}
        />
        <SettingsFormFooter
          action="Create token"
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Form for a new access token, which then shows it once. */
export function NewTokenDialog({ opened, ...form }: NewTokenDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={form.onClose}
      title="New access token"
      closeOnClickOutside={false}
      closeOnEscape={false}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <NewTokenForm {...form} />
    </Modal>
  );
}
