import {
  Card,
  Group,
  Title,
  Text,
  Grid,
  GridCol,
  TextInput,
  Button,
} from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";

/** Search for all entities, on the dashboard. */
export const SearchCard = () => (
  <Card withBorder={true} p="lg" shadow="md" radius="lg">
    {/* Heading, and what the search covers. */}
    <Group gap="md" align="center" mb="xs">
      <IconSearch size={20} aria-hidden />
      <Title order={2} size="h4">
        Quick Search
      </Title>
    </Group>
    <Text c="dimmed">
      Search across all spaces, projects, collections, and objects.
    </Text>
    {/* Search field and button. */}
    <Grid mt="md" gap="md">
      <GridCol span={{ base: 12, sm: 10 }}>
        <TextInput
          variant="filled"
          aria-label="Search"
          placeholder="Search ..."
          radius="md"
          size="md"
        />
      </GridCol>
      <GridCol span={{ base: 12, sm: 2 }}>
        <Button size="md" radius="md" fullWidth variant="filled">
          Search
        </Button>
      </GridCol>
    </Grid>
  </Card>
);
