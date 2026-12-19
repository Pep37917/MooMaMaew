#!/bin/sh
# Run by the nginx image at start-up (/docker-entrypoint.d). certbot renews the
# certificate in another container; nginx only picks it up on a reload.
(while :; do sleep 6h; nginx -s reload; done) &
