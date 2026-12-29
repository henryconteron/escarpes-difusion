# Scarp age by diffusion

[Español](README.md) · English

A web tool to estimate the morphologic age of a fault scarp or a terrace riser from its topographic profile. Paste one profile, or several of the same scarp. The page fits the linear diffusion model, gives the degradation coefficient κt with its uncertainty, and converts it to an age with a published diffusivity κ or your own.

Page: https://henryconteron.github.io/escarpes-difusion/

**The interface is in Spanish.** The table below gives the English name of each section.

| On screen | Meaning | What you get |
|---|---|---|
| El perfil | Profile | Scarp offset and κt from the full profile |
| La pendiente | Slope | κt from two measurements, offset and maximum slope |
| El clima | Climate | The diffusivity κ, published or your own |
| La edad | Age | Age by Monte Carlo, with 68 % and 95 % ranges |
| El tiempo | Time | A forward model of how a scarp degrades |
| Cómo se calcula | How it works | Equations, assumptions, checks and references |

## What it does

- Fits the whole profile with the analytical solution for a scarp that starts vertical (Hanks et al., 1984) or at the angle of repose, with a far-field slope that may differ above and below.
- Profile-likelihood uncertainty for κt, with a correction for correlated points, uncertainty in the initial angle and a joint fit of several profiles.
- Composite scarps of two events. You set the share of the offset in each event.
- Correction for the smoothing of a DEM (Δ²/24 or Δ²/8).
- κ from Hanks et al. (1984), Avouac (1993), Avouac and Peltzer (1993), Nivière and Marquis (2000) and Camelbeeck et al. (2001), with a warning when your offset exceeds those used in the calibration.
- Slope–offset method (Bucknam and Anderson, 1979; Hanks et al., 1984).
- Comparison with nonlinear diffusion (Andrews and Bucknam, 1987).
- Reads CSV, TSV, semicolons or spaces: distance and elevation, x-y-z, or longitude-latitude-elevation.

## About κ

The age depends entirely on κ, which changes with climate, material and scarp height. Almost all calibrations come from arid regions and a few from temperate ones. If there is no published κ for a place like yours, for example in a humid tropical climate, the page gives no age and leaves κt to compare scarps in the same area.

Equation 21 of Hanks et al. (1984) places the half-width of the face at a/α. The exact solution places it at a/(α − β). Their κ = 1.1 m²/ka for the Bonneville shoreline is converted before use; the README in Spanish and *Cómo se calcula* give the details.

## Checks

The tests compare the solution with an independent numerical integrator, recover known parameters from synthetic profiles and measure the coverage of the intervals. With two published profiles of the Bonneville shoreline (Hylland, 2007), the slope method gives κ of 4.96 and 5.05 m²/ka against 4.5 ± 0.3 in the report. **The full-profile fit has not been validated with real profiles of known age.**

## Limits

Linear diffusion on a 2-D profile perpendicular to the scarp, homogeneous material, no erosion or deposition at the base and constant κ.

## Citation and contributions

Citation data are in [CITATION.cff](CITATION.cff) and test commands in [CONTRIBUTING.md](CONTRIBUTING.md). Issues in English are welcome. Issues are public, so please leave out data you do not want to share.

[MIT license](LICENSE).
