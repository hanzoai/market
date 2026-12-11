// How paying works, in the four canonical ways: the whole of it where a buyer
// browses (the front page, every listing page), and only the way in play where a
// buyer pays (checkout). The words are `~/lib/pay`'s; this file only lays them out.

import { Text, XStack, YStack } from '@hanzo/ui'

import { ALIKE, DIRECTORY, ORDER, PRICING, WAYS, type Way } from '~/lib/pay'
import { Go, Mark, Panel, Section } from '~/ui'

/** The four ways, one line each; `marked` are the ways this listing takes. */
export function Paying({ marked }: { marked?: Way[] }) {
  return (
    <YStack data-paying="">
      <Section title="How paying works" says={`Four ways, the same across Hanzo. ${ALIKE}`}>
        <Panel gap="$2">
          {ORDER.map((w) => (
            <YStack key={w} gap="$1" py="$2" borderTopWidth={w === ORDER[0] ? 0 : 1} borderColor="$borderColor" data-way={w}>
              <XStack items="center" gap="$3" flexWrap="wrap">
                <Text fontSize="$3" fontWeight="600" color="$ink">
                  {WAYS[w].label}
                </Text>
                {marked?.includes(w) ? <Mark tone="up" says="This listing" /> : null}
              </XStack>
              <Text fontSize="$2" color="$soft">
                {WAYS[w].says}
              </Text>
              {w === 'plan' ? (
                <XStack gap="$2" flexWrap="wrap" pt="$1">
                  <Go to={PRICING}>Hanzo plans</Go>
                  <Go to={DIRECTORY}>Hanzo’s own apps</Go>
                </XStack>
              ) : null}
            </YStack>
          ))}
        </Panel>
      </Section>
    </YStack>
  )
}

/** The ways a listing takes, as a line beside its price; nothing when it takes none. */
export function Ways({ of }: { of: Way[] }) {
  if (!of.length) return null
  return (
    <Text fontSize="$2" color="$soft" data-ways="">
      {`${of.length === 1 ? 'Way to pay' : 'Ways to pay'}: ${of.map((w) => WAYS[w].label).join(' · ')}`}
    </Text>
  )
}

/** At checkout, the one way being paid, said in full. */
export function Paid({ way }: { way: Way }) {
  return (
    <YStack data-paid={way}>
      <Panel gap="$2">
        <Text fontSize="$2" color="$quiet">
          How you pay
        </Text>
        <Text fontSize="$4" fontWeight="600" color="$ink">
          {WAYS[way].label}
        </Text>
        <Text fontSize="$2" color="$soft">
          {WAYS[way].says}
        </Text>
        {way === 'escrow' ? (
          <Text fontSize="$2" color="$soft">
            {ALIKE}
          </Text>
        ) : null}
      </Panel>
    </YStack>
  )
}
