"use client";

import { Modal, Stack, Text } from "@mantine/core";

import type {
  AccessToken,
  TokenRevocationResult,
} from "@/lib/accessTokens/accessToken";
import { formatUserName } from "@/lib/utils/userFunctions";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface RevokeTokenDialogProps {
  /** The dialog is open while there is one. */
  token: AccessToken | null;
  onClose: () => void;
  onRevoke: (id: string) => Promise<TokenRevocationResult>;
  onDone: (token: AccessToken) => void;
}

function RevokeForm({
  token,
  onClose,
  onRevoke,
  onDone,
}: RevokeTokenDialogProps & { token: AccessToken }) {
  const { submit, sending, failure } = useSettingsForm({
    initial: {},
    check: () => ({}),
    onSubmit: async () => {
      const result = await onRevoke(token.id);
      return result.ok ? { ok: true, code: token.id } : result;
    },
    onDone: () => onDone(token),
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Stack>
        {/* What stops working. */}
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          Revoke {token.name}
          {!token.isOwn && ` of ${formatUserName(token.owner)}`}? Programs that
          use it lose their access at once. This cannot be undone.
        </Text>
        <SettingsFormFooter
          action="Revoke"
          isDangerous
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Asks before an access token becomes useless. */
export function RevokeTokenDialog(props: RevokeTokenDialogProps) {
  const { token, onClose } = props;
  return (
    <Modal
      opened={token !== null}
      onClose={onClose}
      title="Revoke access token"
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      {token && <RevokeForm {...props} token={token} />}
    </Modal>
  );
}
