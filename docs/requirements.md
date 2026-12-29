# Requirements

Each requirement has an identifier that never changes or gets reused. Unit
tests name the requirement they check in square brackets, and
[req-trace](https://github.com/Lamoara/req-trace) uses that to build the
traceability matrix.

`Verification` is either `test` (automated) or `inspection` (checked by eye on
the running display).

## Input data

### PFD-DATA-001 Input format
The display shall accept aircraft records in the adsb.lol v2 format and date
each one at the moment the message was received from the aircraft.
Verification: test

### PFD-DATA-002 Missing values
A value that is missing from the input shall be treated as unavailable and
shall never be shown as zero.
Verification: test

### PFD-DATA-003 Implausible values
Values outside the plausible range of their parameter shall be treated as
unavailable.
Verification: test

### PFD-DATA-004 Aircraft on the ground
When the aircraft reports being on the ground, the altitude shall be replaced
by a GND indication.
Verification: test

### PFD-DATA-005 Data age
Data older than 13 s shall be marked as stale. Data older than 30 s shall be
removed from the display. Samples arrive every 6 s, so one can be lost.
Verification: test

## Track

### PFD-TRK-001 Interpolation
Between two samples the display shall interpolate linearly, so that the
instruments move continuously.
Verification: test

### PFD-TRK-002 Heading interpolation
Heading shall be interpolated along the shortest turn, including across north.
Verification: test

### PFD-TRK-003 Reception gaps
The display shall not interpolate between samples more than 13 s apart.
Verification: test

### PFD-TRK-004 Sample order
Repeated or out of order samples shall be ignored.
Verification: test

## Alerts

### PFD-ALR-001 Alert order
Alerts shall be listed as warning, caution and advisory, in that order, each
level in a different colour.
Verification: test

### PFD-ALR-002 Emergency codes
Transponder codes 7500, 7600 and 7700 shall raise a warning.
Verification: test

### PFD-ALR-003 Bank angle
Bank above 35 degrees to either side shall raise a caution, until it is back
to 33 degrees or less.
Verification: test

### PFD-ALR-004 Altitude deviation
After coming within 100 ft of the selected altitude, deviating more than
300 ft from it shall raise a caution, until the error is 200 ft or less.
Selecting another altitude shall cancel it.
Verification: test

### PFD-ALR-005 Speed below 10,000 ft
Below 10,000 ft, more than 255 kt IAS shall raise an advisory, until the speed
is 250 kt or less.
Verification: test

### PFD-ALR-006 Data failure
Stale or lost data shall raise a caution.
Verification: test

### PFD-ALR-007 Alerts without data
An unavailable value shall not raise the alert that depends on it.
Verification: test
