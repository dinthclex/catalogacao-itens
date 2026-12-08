# --
# Kernel/Modules/AgentMapaInventario.pm - mapa dos prédios e inventário de rede dentro do Znuny
# [343ª rodada do catalogacao-itens, 13/11/2026]
# Pedido: "Além da versão que você fez para ser extensão de navegador, já faça uma versão para ser colocada dentro do servidor, podendo
# funcionar junto com o Znuny."
# O que faz: Action=AgentMapaInventario
#   (sem Subaction)            tela "Mapa" dentro do Znuny (o visualizador leve num quadro);
#   Subaction=Ler;Chave=...    devolve o JSON guardado (inventario, config, mapa-importado, campos);
#   Subaction=Versao;Chave=... devolve só a versão (data de gravação), para os outros atendentes saberem que mudou;
#   Subaction=Gravar (POST)    grava o JSON; exige o ChallengeToken e que o atendente esteja num dos grupos de MapaInventario::GruposEscrita.
# Os dados ficam em <Home>/var/mapa-inventario/<chave>.json (um arquivo por chave, com cópia .bak da gravação anterior).
# Não foi testado num Znuny real nesta rodada.
# --
# This software comes with ABSOLUTELY NO WARRANTY. Licença MIT (a mesma do catalogacao-itens).
# --

package Kernel::Modules::AgentMapaInventario;

use strict;
use warnings;

our $ObjectManagerDisabled = 1;

sub new {
    my ( $Type, %Param ) = @_;

    my $Self = {%Param};
    bless( $Self, $Type );

    return $Self;
}

sub Run {
    my ( $Self, %Param ) = @_;

    my $LayoutObject = $Kernel::OM->Get('Kernel::Output::HTML::Layout');
    my $ParamObject  = $Kernel::OM->Get('Kernel::System::Web::Request');
    my $ConfigObject = $Kernel::OM->Get('Kernel::Config');
    my $MainObject   = $Kernel::OM->Get('Kernel::System::Main');
    my $JSONObject   = $Kernel::OM->Get('Kernel::System::JSON');

    my %ChavesValidas = map { $_ => 1 } qw(inventario config mapa-importado campos);
    my $Pasta         = $ConfigObject->Get('Home') . '/var/mapa-inventario';
    my $Subaction     = $Self->{Subaction} || '';

    my $Responder = sub {
        my ($JSON) = @_;
        return $LayoutObject->Attachment(
            ContentType => 'application/json; charset=utf-8',
            Content     => $JSON,
            Type        => 'inline',
            NoCache     => 1,
        );
    };

    if ( $Subaction eq 'Ler' || $Subaction eq 'Versao' || $Subaction eq 'Gravar' ) {

        my $Chave = $ParamObject->GetParam( Param => 'Chave' ) || '';
        if ( !$ChavesValidas{$Chave} ) {
            return $Responder->('{"Ok":0,"Erro":"Chave desconhecida"}');
        }
        my $Arquivo = "$Pasta/$Chave.json";

        if ( $Subaction eq 'Ler' || $Subaction eq 'Versao' ) {
            if ( !-e $Arquivo ) {
                return $Responder->('{"Ok":1,"Existe":0,"Versao":0}');
            }
            my $Versao = ( stat($Arquivo) )[9] || 0;
            if ( $Subaction eq 'Versao' ) {
                return $Responder->( '{"Ok":1,"Existe":1,"Versao":' . $Versao . '}' );
            }
            my $ConteudoRef = $MainObject->FileRead(
                Location        => $Arquivo,
                Mode            => 'utf8',
                DisableWarnings => 1,
            );
            if ( !$ConteudoRef || !defined ${$ConteudoRef} || ${$ConteudoRef} eq '' ) {
                return $Responder->('{"Ok":1,"Existe":0,"Versao":0}');
            }

            # o arquivo já é JSON conferido na gravação: vai como está, sem decodificar e codificar de novo
            return $Responder->( '{"Ok":1,"Existe":1,"Versao":' . $Versao . ',"Dados":' . ${$ConteudoRef} . '}' );
        }

        # ---------- Gravar ----------
        $LayoutObject->ChallengeTokenCheck();

        my $GruposRef = $ConfigObject->Get('MapaInventario::GruposEscrita') || ['users'];
        my $Pode      = 0;
        my $GroupObject = $Kernel::OM->Get('Kernel::System::Group');
        GRUPO:
        for my $Grupo ( @{$GruposRef} ) {
            next GRUPO if !$Grupo;
            my $Tem = $GroupObject->PermissionCheck(
                UserID    => $Self->{UserID},
                GroupName => $Grupo,
                Type      => 'rw',
            );
            if ($Tem) { $Pode = 1; last GRUPO; }
        }
        if ( !$Pode ) {
            return $Responder->('{"Ok":0,"Erro":"Sem permissao de escrita (MapaInventario::GruposEscrita)"}');
        }

        my $Dados = $ParamObject->GetParam( Param => 'Dados' );
        if ( !defined $Dados || $Dados eq '' ) {
            return $Responder->('{"Ok":0,"Erro":"Sem dados"}');
        }
        my $LimiteMB = $ConfigObject->Get('MapaInventario::TamanhoMaximoMB') || 30;
        if ( length($Dados) > $LimiteMB * 1024 * 1024 ) {
            return $Responder->('{"Ok":0,"Erro":"Dados grandes demais"}');
        }

        # só grava JSON de verdade
        my $Conferido = $JSONObject->Decode( Data => $Dados );
        if ( !defined $Conferido ) {
            return $Responder->('{"Ok":0,"Erro":"JSON invalido"}');
        }

        if ( !-d $Pasta ) {
            if ( !mkdir( $Pasta, 0770 ) ) {    ## no critic
                return $Responder->('{"Ok":0,"Erro":"Nao foi possivel criar var/mapa-inventario"}');
            }
        }
        if ( -e $Arquivo ) {
            rename( $Arquivo, "$Arquivo.bak" );    # guarda a gravação anterior
        }
        my $Gravado = $MainObject->FileWrite(
            Location   => $Arquivo,
            Content    => \$Dados,
            Mode       => 'utf8',
            Permission => '660',
        );
        if ( !$Gravado ) {
            rename( "$Arquivo.bak", $Arquivo ) if -e "$Arquivo.bak";
            return $Responder->('{"Ok":0,"Erro":"Falha ao gravar"}');
        }
        my $Versao = ( stat($Arquivo) )[9] || time();

        return $Responder->( '{"Ok":1,"Versao":' . $Versao . '}' );
    }

    # ---------- tela "Mapa" ----------
    my $Output = $LayoutObject->Header();
    $Output .= $LayoutObject->NavigationBar();
    $Output .= $LayoutObject->Output(
        TemplateFile => 'AgentMapaInventario',
        Data         => {},
    );
    $Output .= $LayoutObject->Footer();

    return $Output;
}

1;
