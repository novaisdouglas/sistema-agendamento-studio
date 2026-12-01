package com.example.agendamento_api.domain.repository;

import com.example.agendamento_api.domain.model.Servico;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ServicoRepository extends JpaRepository<Servico, Long> {

    List<Servico> findAllByOrderByIdAsc();

}