package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.helpdesk.ai.TicketCreatedEvent;
import com.koktelo.helpdesk.repository.TicketStore;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

@ExtendWith(MockitoExtension.class)
class SupportTicketServiceTest {

    @Mock
    private TicketStore store;

    @Mock
    private ApplicationEventPublisher events;

    @InjectMocks
    private SupportTicketService service;

    @Test
    void createSavesThenStartsAutoReply() {
        given(store.create(7L, "제목", "내용")).willReturn(12L);

        assertThat(service.create(7L, "제목", "내용")).isEqualTo(12L);
        verify(events).publishEvent(new TicketCreatedEvent(12L));
    }

    @Test
    void othersTicketIs404() {
        given(store.findOwned(12L, 8L)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service.detail(12L, 8L))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.TICKET_NOT_FOUND));
    }
}
