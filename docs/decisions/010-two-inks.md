# 010. The interface is printed in inks

**Status:** accepted

## Context
The hardest thing to see in a schema-driven app is which parts of the screen came from where.

## Decision
Borrow from print, where one image is built from separate single-colour plates. Colour has a fixed
meaning everywhere in Overprint:
- **blue** is schema: labels, types, order, layout
- **orange** is data: values belonging to a record
- **green** is behaviour: rules and actions

X-ray mode tints the real product with these inks. The brand comes from the same idea: an overprint is
what you see when the plates land on top of each other.

## Consequences
Those three colours can't be used as decoration, so ordinary buttons are black and status badges are
drawn with shape as well as tone.
