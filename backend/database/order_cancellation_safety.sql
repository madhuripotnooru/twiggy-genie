USE twiggy_genie;

DROP TRIGGER IF EXISTS check_order_cancellation;

DELIMITER $$

CREATE TRIGGER check_order_cancellation
BEFORE UPDATE ON orders
FOR EACH ROW
BEGIN
    IF NEW.status = 'cancelled'
       AND OLD.status <> 'cancelled'
       AND (
           OLD.status NOT IN ('placed', 'preparing')
           OR TIMESTAMPDIFF(
               SECOND, OLD.created_at, NOW()
           ) >= 30
       )
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Order cancellation period ended';
    END IF;
END$$

DELIMITER ;