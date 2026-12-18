### Tuning Out the Noise

A SIEM's detections don't stay accurate on their own. Week 4 had you pick a threshold for one detection and showed you the trade-off: too low and routine behavior buries real incidents, too high and an attack slips underneath unnoticed. Tuning is what that same trade-off looks like once you're not setting one threshold on paper but watching dozens of live detections against a real, changing environment, week after week. A threshold that was right in October can be wrong in December, because the environment it was sized against isn't the same one anymore.

Three things change under a detection without anyone touching its code. New starters and a new department change what normal traffic looks like. A new tool the IT team rolls out can look, to a detection built before it existed, exactly like the thing that detection was written to catch. And attackers adjust: a technique that used to be loud enough to trip a threshold gets slower and quieter once word gets around that the threshold exists. A detection that was well-tuned the day it shipped drifts out of tune for reasons that have nothing to do with how well it was written.

Left untuned, a noisy detection doesn't just waste a few minutes. It teaches the analysts reading its alerts to stop reading them closely, because nine false alarms in a row make the tenth, real one easy to wave through the same way. That's the mechanism behind the alert-fatigue numbers you read in Week 1's AI lesson: the problem isn't only volume, it's what volume does to judgment over time. Tuning is the maintenance that keeps a queue worth reading closely in the first place, and it's a routine job, not a one-time fix. A SOC reviews its detections' false-positive rates on a schedule, raises or lowers thresholds as the baseline moves, and retires or rewrites a detection that's stopped earning the attention it costs.

Tuning also runs the other direction. A detection that's gone quiet isn't necessarily a sign everything is fine. It can mean a log source stopped reporting, a filter got too aggressive, or a technique moved somewhere that detection never covered. Checking that a detection still fires on the behavior it was built to catch, not just that it's stayed quiet, is part of the same maintenance.

<div class="pv-ref">
<p class="pv-ref__term">Tuning</p>
<dl>
<dt>Is</dt><dd>Adjusting a detection as the baseline it was sized against moves</dd><dt>Untuned too low</dt><dd>Real alerts drown in noise, judgment erodes</dd><dt>Untuned too high, or silent</dt><dd>An attack, or a broken log source, goes unnoticed</dd><dt>Schedule</dt><dd>Review false-positive rates on a fixed cadence, not only after an incident</dd></dl>
</div>
